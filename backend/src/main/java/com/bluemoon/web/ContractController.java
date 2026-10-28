package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/contracts")
public class ContractController {
    private final RentalContractRepository contractRepository;
    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;
    private final BuildingRepository buildingRepository;
    private final AuditService auditService;

    public ContractController(RentalContractRepository contractRepository, ApartmentRepository apartmentRepository,
                              ResidentRepository residentRepository, BuildingRepository buildingRepository,
                              AuditService auditService) {
        this.contractRepository = contractRepository;
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
        this.buildingRepository = buildingRepository;
        this.auditService = auditService;
    }

    public record ContractRequest(Long apartmentId, Long residentId, String startDate, String endDate,
                                  BigDecimal rentAmount, BigDecimal deposit, String status, String note) {
    }

    public record EndRequest(String endDate, String note) {
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public List<Map<String, Object>> list(@RequestParam(required = false) Long buildingId,
                                          @RequestParam(required = false) Long apartmentId,
                                          @RequestParam(required = false) Long residentId,
                                          @RequestParam(required = false) String status,
                                          @RequestParam(required = false) String search) {
        return contractRepository.findAll().stream()
                .filter(c -> apartmentId == null || apartmentId.equals(c.apartmentId))
                .filter(c -> residentId == null || residentId.equals(c.residentId))
                .filter(c -> buildingId == null || apartmentRepository.findById(c.apartmentId)
                        .map(a -> buildingId.equals(a.buildingId)).orElse(false))
                .filter(c -> status == null || status.isBlank() || status.equals(effectiveStatus(c)))
                .filter(c -> {
                    if (search == null || search.isBlank()) return true;
                    String q = search.toLowerCase();
                    Apartment a = apartmentRepository.findById(c.apartmentId).orElse(null);
                    Resident r = residentRepository.findById(c.residentId).orElse(null);
                    return (a != null && a.code.toLowerCase().contains(q))
                            || (r != null && (r.fullName.toLowerCase().contains(q)
                            || r.code.toLowerCase().contains(q)
                            || (r.phone != null && r.phone.contains(q))));
                })
                .sorted(Comparator.comparing((RentalContract c) -> c.startDate).reversed())
                .map(this::view).toList();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public Map<String, Object> detail(@PathVariable Long id) {
        return view(find(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> create(@RequestBody ContractRequest body, @AuthenticationPrincipal AuthUser user) {
        validate(body, null);
        RentalContract c = new RentalContract();
        apply(c, body);
        c.createdAt = LocalDateTime.now();
        contractRepository.save(c);
        syncResidentApartment(c);
        auditService.log(user.username(), "Tạo hợp đồng thuê", "CONTRACT", c.id,
                "Căn hộ " + c.apartmentId + " - cư dân " + c.residentId);
        return view(c);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> update(@PathVariable Long id, @RequestBody ContractRequest body,
                                      @AuthenticationPrincipal AuthUser user) {
        RentalContract c = find(id);
        validate(body, id);
        apply(c, body);
        contractRepository.save(c);
        syncResidentApartment(c);
        auditService.log(user.username(), "Cập nhật hợp đồng thuê", "CONTRACT", c.id,
                "Căn hộ " + c.apartmentId + " - cư dân " + c.residentId);
        return view(c);
    }

    @PatchMapping("/{id}/end")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> end(@PathVariable Long id, @RequestBody EndRequest body,
                                   @AuthenticationPrincipal AuthUser user) {
        RentalContract c = find(id);
        c.endDate = body.endDate() == null || body.endDate().isBlank() ? LocalDate.now() : LocalDate.parse(body.endDate());
        c.status = "TERMINATED";
        if (body.note() != null && !body.note().isBlank()) {
            c.note = body.note().trim();
        }
        contractRepository.save(c);
        auditService.log(user.username(), "Kết thúc hợp đồng thuê", "CONTRACT", c.id,
                "Kết thúc ngày " + c.endDate);
        return view(c);
    }

    private RentalContract find(Long id) {
        return contractRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hợp đồng thuê"));
    }

    private void validate(ContractRequest body, Long id) {
        if (body.apartmentId() == null) throw ApiException.badRequest("Vui lòng chọn căn hộ");
        if (body.residentId() == null) throw ApiException.badRequest("Vui lòng chọn cư dân");
        if (body.startDate() == null || body.startDate().isBlank()) throw ApiException.badRequest("Vui lòng chọn ngày bắt đầu");
        Apartment apartment = apartmentRepository.findById(body.apartmentId())
                .orElseThrow(() -> ApiException.badRequest("Căn hộ không tồn tại"));
        Resident resident = residentRepository.findById(body.residentId())
                .orElseThrow(() -> ApiException.badRequest("Cư dân không tồn tại"));
        if (resident.apartmentId != null && !resident.apartmentId.equals(apartment.id)) {
            throw ApiException.badRequest("Cư dân đang được liên kết với căn hộ khác. Vui lòng kết thúc liên kết cũ trước.");
        }
        boolean activeExists = contractRepository.findAll().stream()
                .anyMatch(c -> !c.id.equals(id)
                        && c.apartmentId.equals(apartment.id)
                        && c.residentId.equals(resident.id)
                        && "ACTIVE".equals(effectiveStatus(c)));
        if (activeExists) {
            throw ApiException.badRequest("Đã tồn tại hợp đồng đang hiệu lực cho cư dân và căn hộ này");
        }
        if (body.endDate() != null && !body.endDate().isBlank()
                && LocalDate.parse(body.endDate()).isBefore(LocalDate.parse(body.startDate()))) {
            throw ApiException.badRequest("Ngày kết thúc phải sau ngày bắt đầu");
        }
    }

    private void apply(RentalContract c, ContractRequest body) {
        c.apartmentId = body.apartmentId();
        c.residentId = body.residentId();
        c.startDate = LocalDate.parse(body.startDate());
        c.endDate = body.endDate() == null || body.endDate().isBlank() ? null : LocalDate.parse(body.endDate());
        c.rentAmount = body.rentAmount() == null ? BigDecimal.ZERO : body.rentAmount();
        c.deposit = body.deposit() == null ? BigDecimal.ZERO : body.deposit();
        c.status = body.status() == null || body.status().isBlank() ? "ACTIVE" : body.status();
        c.note = body.note();
    }

    private void syncResidentApartment(RentalContract c) {
        if (!"ACTIVE".equals(effectiveStatus(c))) return;
        residentRepository.findById(c.residentId).ifPresent(r -> {
            if (r.apartmentId == null) {
                r.apartmentId = c.apartmentId;
                r.relationship = "TENANT";
                r.startDate = c.startDate;
                r.endDate = c.endDate;
                r.status = "ACTIVE";
                residentRepository.save(r);
            }
        });
    }

    private String effectiveStatus(RentalContract c) {
        if ("ACTIVE".equals(c.status) && c.endDate != null && c.endDate.isBefore(LocalDate.now())) {
            return "EXPIRED";
        }
        return c.status;
    }

    private Map<String, Object> view(RentalContract c) {
        Apartment a = apartmentRepository.findById(c.apartmentId).orElse(null);
        Building b = a == null ? null : buildingRepository.findById(a.buildingId).orElse(null);
        Resident r = residentRepository.findById(c.residentId).orElse(null);
        return Common.map(
                "id", c.id, "apartmentId", c.apartmentId,
                "apartmentCode", a == null ? "" : a.code,
                "buildingId", b == null ? null : b.id,
                "buildingCode", b == null ? "" : b.code,
                "buildingName", b == null ? "" : b.name,
                "residentId", c.residentId,
                "residentCode", r == null ? "" : r.code,
                "residentName", r == null ? "" : r.fullName,
                "phone", r == null ? "" : r.phone,
                "startDate", c.startDate, "endDate", c.endDate,
                "rentAmount", c.rentAmount, "deposit", c.deposit,
                "status", effectiveStatus(c), "note", c.note,
                "createdAt", c.createdAt);
    }
}
