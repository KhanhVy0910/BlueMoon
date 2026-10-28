package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/residents")
public class ResidentController {
    private final ResidentRepository residentRepository;
    private final ApartmentRepository apartmentRepository;
    private final InvoiceRepository invoiceRepository;
    private final VehicleRepository vehicleRepository;
    private final MaintenanceRequestRepository requestRepository;
    private final AuditLogRepository auditLogRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public ResidentController(ResidentRepository residentRepository, ApartmentRepository apartmentRepository,
                              InvoiceRepository invoiceRepository, VehicleRepository vehicleRepository,
                              MaintenanceRequestRepository requestRepository, AuditLogRepository auditLogRepository,
                              ViewService viewService, AuditService auditService) {
        this.residentRepository = residentRepository;
        this.apartmentRepository = apartmentRepository;
        this.invoiceRepository = invoiceRepository;
        this.vehicleRepository = vehicleRepository;
        this.requestRepository = requestRepository;
        this.auditLogRepository = auditLogRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record ResidentRequest(String code, String fullName, String phone, String email, Long apartmentId,
                                  String relationship, String startDate, String endDate, String status) {
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public List<Map<String, Object>> list(@RequestParam(required = false) String search,
                                          @RequestParam(required = false) Long buildingId,
                                          @RequestParam(required = false) String status,
                                          @RequestParam(required = false) String relationship,
                                          @RequestParam(required = false) Long apartmentId) {
        return residentRepository.findAll().stream()
                .filter(r -> buildingId == null || apartmentRepository.findById(r.apartmentId == null ? -1 : r.apartmentId)
                        .map(a -> buildingId.equals(a.buildingId)).orElse(false))
                .filter(r -> status == null || status.isBlank() || status.equals(r.status))
                .filter(r -> relationship == null || relationship.isBlank() || relationship.equals(r.relationship))
                .filter(r -> apartmentId == null || apartmentId.equals(r.apartmentId))
                .filter(r -> search == null || search.isBlank()
                        || (r.fullName != null && r.fullName.toLowerCase().contains(search.toLowerCase()))
                        || (r.code != null && r.code.toLowerCase().contains(search.toLowerCase()))
                        || (r.phone != null && r.phone.contains(search)))
                .sorted(Comparator.comparing((Resident r) -> r.code))
                .map(viewService::residentView).toList();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public Map<String, Object> detail(@PathVariable Long id) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        Map<String, Object> result = viewService.residentView(r);
        if (r.apartmentId != null) {
            result.put("invoiceList", invoiceRepository.findByApartmentIdOrderByIssuedAtDesc(r.apartmentId).stream()
                    .map(viewService::invoiceView).toList());
            result.put("debt", viewService.apartmentDebt(r.apartmentId));
            result.put("vehicleList", vehicleRepository.findByApartmentId(r.apartmentId).stream()
                    .map(viewService::vehicleView).toList());
            result.put("apartmentResidents", residentRepository.findByApartmentId(r.apartmentId).stream()
                    .map(viewService::residentView).toList());
        }
        result.put("requestList", requestRepository.findByApartmentIdOrderByCreatedAtDesc(
                r.apartmentId == null ? -1 : r.apartmentId).stream().map(viewService::requestView).toList());
        result.put("history", auditLogRepository
                .findByEntityTypeAndEntityIdOrderByCreatedAtDesc("RESIDENT", String.valueOf(id)));
        return result;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> create(@RequestBody ResidentRequest request, @AuthenticationPrincipal AuthUser user) {
        validate(request, null);
        Resident r = new Resident();
        apply(r, request);
        if (r.code == null || r.code.isBlank()) {
            r.code = nextCode();
        }
        residentRepository.save(r);
        linkOwnerApartment(r);
        auditService.log(user.username(), "Thêm cư dân", "RESIDENT", r.id,
                "Thêm cư dân " + r.fullName + " vào căn hộ");
        return viewService.residentView(r);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> update(@PathVariable Long id, @RequestBody ResidentRequest request,
                                      @AuthenticationPrincipal AuthUser user) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        Long oldApartmentId = r.apartmentId;
        validate(request, id);
        apply(r, request);
        residentRepository.save(r);
        if (oldApartmentId != null && !oldApartmentId.equals(r.apartmentId)) {
            apartmentRepository.findById(oldApartmentId).ifPresent(a -> {
                if (id.equals(a.ownerId)) a.ownerId = null;
                apartmentRepository.save(a);
            });
        }
        linkOwnerApartment(r);
        auditService.log(user.username(), "Cập nhật cư dân", "RESIDENT", r.id, "Cập nhật hồ sơ " + r.fullName);
        return viewService.residentView(r);
    }

    @PatchMapping("/{id}/move-out")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> moveOut(@PathVariable Long id, @RequestBody Map<String, String> body,
                                       @AuthenticationPrincipal AuthUser user) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        String endDate = body.get("endDate");
        r.endDate = endDate == null || endDate.isBlank() ? LocalDate.now() : LocalDate.parse(endDate);
        r.status = "INACTIVE";
        residentRepository.save(r);
        if (r.apartmentId != null) {
            apartmentRepository.findById(r.apartmentId).ifPresent(a -> {
                if (id.equals(a.ownerId)) {
                    a.ownerId = null;
                    apartmentRepository.save(a);
                }
            });
        }
        auditService.log(user.username(), "Chuyển đi", "RESIDENT", r.id,
                "Kết thúc cư trú ngày " + r.endDate);
        return viewService.residentView(r);
    }

    @PatchMapping("/{id}/transfer")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> transfer(@PathVariable Long id, @RequestBody Map<String, Object> body,
                                        @AuthenticationPrincipal AuthUser user) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        Long newApartmentId = body.get("apartmentId") == null ? null : Long.valueOf(String.valueOf(body.get("apartmentId")));
        if (newApartmentId == null) throw ApiException.badRequest("Vui lòng chọn căn hộ mới");
        Apartment apartment = apartmentRepository.findById(newApartmentId)
                .orElseThrow(() -> ApiException.badRequest("Căn hộ không tồn tại"));
        Long oldApartmentId = r.apartmentId;
        r.apartmentId = newApartmentId;
        if (body.get("startDate") != null) r.startDate = LocalDate.parse(String.valueOf(body.get("startDate")));
        residentRepository.save(r);
        if (oldApartmentId != null) {
            apartmentRepository.findById(oldApartmentId).ifPresent(a -> {
                if (id.equals(a.ownerId)) a.ownerId = null;
                apartmentRepository.save(a);
            });
        }
        if ("OWNER".equals(r.relationship)) {
            apartment.ownerId = r.id;
            apartment.status = "OCCUPIED";
            apartmentRepository.save(apartment);
        }
        auditService.log(user.username(), "Chuyển căn hộ", "RESIDENT", r.id,
                "Chuyển " + r.fullName + " sang căn hộ " + apartment.code);
        return viewService.residentView(r);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> status(@PathVariable Long id, @RequestBody Map<String, String> body,
                                      @AuthenticationPrincipal AuthUser user) {
        Resident r = residentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        r.status = body.getOrDefault("status", r.status);
        residentRepository.save(r);
        auditService.log(user.username(), "Đổi trạng thái cư dân", "RESIDENT", r.id, "Trạng thái: " + r.status);
        return viewService.residentView(r);
    }

    private void validate(ResidentRequest request, Long excludeId) {
        if (request.fullName() == null || request.fullName().isBlank()) {
            throw ApiException.badRequest("Họ tên cư dân không được để trống");
        }
        if (request.code() != null && !request.code().isBlank()) {
            residentRepository.findAll().stream()
                    .filter(r -> !r.id.equals(excludeId))
                    .filter(r -> r.code.equalsIgnoreCase(request.code().trim()))
                    .findFirst().ifPresent(r -> {
                        throw ApiException.conflict("Mã cư dân đã tồn tại");
                    });
        }
        if (request.apartmentId() != null) {
            apartmentRepository.findById(request.apartmentId())
                    .orElseThrow(() -> ApiException.badRequest("Căn hộ không tồn tại"));
        }
    }

    private void apply(Resident r, ResidentRequest request) {
        if (request.code() != null && !request.code().isBlank()) r.code = request.code().trim().toUpperCase();
        r.fullName = request.fullName().trim();
        r.phone = request.phone();
        r.email = request.email();
        r.apartmentId = request.apartmentId();
        r.relationship = request.relationship() == null ? "MEMBER" : request.relationship();
        r.startDate = request.startDate() == null || request.startDate().isBlank()
                ? LocalDate.now() : LocalDate.parse(request.startDate());
        r.endDate = request.endDate() == null || request.endDate().isBlank()
                ? null : LocalDate.parse(request.endDate());
        r.status = request.status() == null ? "ACTIVE" : request.status();
    }

    private void linkOwnerApartment(Resident r) {
        if (r.apartmentId == null) return;
        apartmentRepository.findById(r.apartmentId).ifPresent(a -> {
            if ("OWNER".equals(r.relationship)) {
                a.ownerId = r.id;
            }
            if ("ACTIVE".equals(r.status) && "VACANT".equals(a.status)) {
                a.status = "OCCUPIED";
            }
            apartmentRepository.save(a);
        });
    }

    private String nextCode() {
        int seq = 1;
        while (residentRepository.existsByCodeIgnoreCase("R-" + String.format("%04d", seq))) {
            seq++;
        }
        return "R-" + String.format("%04d", seq);
    }
}
