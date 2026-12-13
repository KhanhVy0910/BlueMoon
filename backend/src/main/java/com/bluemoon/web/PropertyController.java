package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PropertyController {
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ApartmentRepository apartmentRepository;
    private final ApartmentStatusHistoryRepository historyRepository;
    private final HouseholdRepository householdRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public PropertyController(BuildingRepository buildingRepository, FloorRepository floorRepository,
                              ApartmentRepository apartmentRepository,
                              ApartmentStatusHistoryRepository historyRepository,
                              HouseholdRepository householdRepository,
                              ViewService viewService, AuditService auditService) {
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.apartmentRepository = apartmentRepository;
        this.historyRepository = historyRepository;
        this.householdRepository = householdRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record BuildingRequest(String code, String name, String note, String status) {
    }

    public record FloorRequest(Long buildingId, Integer floorNumber, String status) {
    }

    public record ApartmentRequest(String apartmentCode, Long floorId, BigDecimal area,
                                   String apartmentType, String note, String status) {
    }

    public record StatusRequest(String status, String reason) {
    }

    // ---------- Buildings ----------
    @GetMapping("/buildings")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> buildings() {
        return buildingRepository.findAllByOrderByCodeAsc().stream().map(viewService::buildingView).toList();
    }

    @PostMapping("/buildings")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createBuilding(@AuthenticationPrincipal AuthUser user, @RequestBody BuildingRequest req) {
        if (req.code() == null || req.code().isBlank() || req.name() == null || req.name().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập mã và tên tòa nhà");
        }
        if (buildingRepository.existsByCodeIgnoreCase(req.code())) {
            throw ApiException.conflict("Mã tòa nhà đã tồn tại");
        }
        Building b = new Building();
        b.code = req.code().trim();
        b.name = req.name().trim();
        b.note = req.note();
        b.status = req.status() == null ? "ACTIVE" : req.status();
        buildingRepository.save(b);
        auditService.log(user.id(), "Tạo tòa nhà", "BUILDING", b.id, "Tạo tòa nhà " + b.code);
        return viewService.buildingView(b);
    }

    @PutMapping("/buildings/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateBuilding(@AuthenticationPrincipal AuthUser user,
                                              @PathVariable Long id, @RequestBody BuildingRequest req) {
        Building b = buildingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        if (req.name() != null && !req.name().isBlank()) b.name = req.name().trim();
        if (req.note() != null) b.note = req.note();
        b.updatedAt = LocalDateTime.now();
        buildingRepository.save(b);
        auditService.log(user.id(), "Cập nhật tòa nhà", "BUILDING", b.id, "Cập nhật tòa nhà " + b.code);
        return viewService.buildingView(b);
    }

    @PatchMapping("/buildings/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> buildingStatus(@AuthenticationPrincipal AuthUser user,
                                              @PathVariable Long id, @RequestBody StatusRequest req) {
        Building b = buildingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        b.status = req.status();
        b.updatedAt = LocalDateTime.now();
        buildingRepository.save(b);
        auditService.log(user.id(), "Đổi trạng thái tòa nhà", "BUILDING", b.id, "Trạng thái: " + b.status);
        return viewService.buildingView(b);
    }

    // ---------- Floors ----------
    @GetMapping("/floors")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> floors(@RequestParam(required = false) Long buildingId) {
        List<Floor> floors = buildingId == null
                ? floorRepository.findAll()
                : floorRepository.findByBuildingIdOrderByFloorNumberAsc(buildingId);
        return floors.stream().map(viewService::floorView).toList();
    }

    @PostMapping("/floors")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createFloor(@AuthenticationPrincipal AuthUser user, @RequestBody FloorRequest req) {
        if (req.buildingId() == null || req.floorNumber() == null) {
            throw ApiException.badRequest("Vui lòng chọn tòa nhà và số tầng");
        }
        buildingRepository.findById(req.buildingId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        if (floorRepository.findByBuildingIdAndFloorNumber(req.buildingId(), req.floorNumber()).isPresent()) {
            throw ApiException.conflict("Tầng này đã tồn tại trong tòa nhà");
        }
        Floor f = new Floor();
        f.buildingId = req.buildingId();
        f.floorNumber = req.floorNumber();
        f.status = req.status() == null ? "ACTIVE" : req.status();
        floorRepository.save(f);
        auditService.log(user.id(), "Tạo tầng", "FLOOR", f.id, "Tầng " + f.floorNumber);
        return viewService.floorView(f);
    }

    @PutMapping("/floors/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateFloor(@AuthenticationPrincipal AuthUser user,
                                           @PathVariable Long id, @RequestBody FloorRequest req) {
        Floor f = floorRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tầng"));
        if (req.floorNumber() != null && !req.floorNumber().equals(f.floorNumber)) {
            if (floorRepository.findByBuildingIdAndFloorNumber(f.buildingId, req.floorNumber()).isPresent()) {
                throw ApiException.conflict("Tầng này đã tồn tại trong tòa nhà");
            }
            f.floorNumber = req.floorNumber();
        }
        if (req.status() != null) f.status = req.status();
        f.updatedAt = LocalDateTime.now();
        floorRepository.save(f);
        auditService.log(user.id(), "Cập nhật tầng", "FLOOR", f.id, "Tầng " + f.floorNumber);
        return viewService.floorView(f);
    }

    @DeleteMapping("/floors/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> deleteFloor(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Floor f = floorRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tầng"));
        if (!apartmentRepository.findByFloorId(id).isEmpty()) {
            throw ApiException.badRequest("Không thể xóa tầng đang có căn hộ");
        }
        floorRepository.delete(f);
        auditService.log(user.id(), "Xóa tầng", "FLOOR", id, "Đã xóa tầng");
        return Common.map("message", "Đã xóa tầng");
    }

    // ---------- Apartments ----------
    @GetMapping("/apartments")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> apartments(@RequestParam(required = false) Long floorId,
                                                @RequestParam(required = false) Long buildingId,
                                                @RequestParam(required = false) String status) {
        List<Apartment> apartments;
        if (floorId != null) {
            apartments = apartmentRepository.findByFloorId(floorId);
        } else if (buildingId != null) {
            List<Long> floorIds = floorRepository.findByBuildingIdOrderByFloorNumberAsc(buildingId)
                    .stream().map(f -> f.id).toList();
            apartments = floorIds.isEmpty() ? new ArrayList<>() : apartmentRepository.findByFloorIdIn(floorIds);
        } else {
            apartments = apartmentRepository.findAllByOrderByApartmentCodeAsc();
        }
        return apartments.stream()
                .filter(a -> status == null || status.isBlank() || status.equals(a.status))
                .map(viewService::apartmentView).toList();
    }

    @GetMapping("/apartments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> apartment(@PathVariable Long id) {
        Apartment a = apartmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        return viewService.apartmentView(a);
    }

    @GetMapping("/apartments/{id}/status-history")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public List<Map<String, Object>> statusHistory(@PathVariable Long id) {
        return historyRepository.findByApartmentIdOrderByChangedAtDesc(id).stream()
                .map(h -> Common.map("id", h.id, "oldStatus", h.oldStatus, "newStatus", h.newStatus,
                        "reason", h.reason, "changedBy", h.changedBy, "changedAt", h.changedAt))
                .toList();
    }

    @PostMapping("/apartments")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createApartment(@AuthenticationPrincipal AuthUser user,
                                               @RequestBody ApartmentRequest req) {
        if (req.apartmentCode() == null || req.apartmentCode().isBlank()
                || req.floorId() == null || req.area() == null || req.apartmentType() == null) {
            throw ApiException.badRequest("Vui lòng nhập mã căn hộ, tầng, diện tích và loại căn hộ");
        }
        if (apartmentRepository.existsByApartmentCodeIgnoreCase(req.apartmentCode())) {
            throw ApiException.conflict("Mã căn hộ đã tồn tại");
        }
        floorRepository.findById(req.floorId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tầng"));
        Apartment a = new Apartment();
        a.apartmentCode = req.apartmentCode().trim();
        a.floorId = req.floorId();
        a.area = req.area();
        a.apartmentType = req.apartmentType();
        a.note = req.note();
        a.status = req.status() == null ? "VACANT" : req.status();
        apartmentRepository.save(a);
        historyRepository.save(history(a, null, a.status, "Tạo căn hộ", user.id()));
        auditService.log(user.id(), "Tạo căn hộ", "APARTMENT", a.id, "Tạo căn hộ " + a.apartmentCode);
        return viewService.apartmentView(a);
    }

    @PutMapping("/apartments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateApartment(@AuthenticationPrincipal AuthUser user,
                                               @PathVariable Long id, @RequestBody ApartmentRequest req) {
        Apartment a = apartmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        if (req.floorId() != null) a.floorId = req.floorId();
        if (req.area() != null) a.area = req.area();
        if (req.apartmentType() != null) a.apartmentType = req.apartmentType();
        if (req.note() != null) a.note = req.note();
        if (req.apartmentCode() != null && !req.apartmentCode().isBlank()
                && !req.apartmentCode().equalsIgnoreCase(a.apartmentCode)) {
            if (apartmentRepository.existsByApartmentCodeIgnoreCase(req.apartmentCode())) {
                throw ApiException.conflict("Mã căn hộ đã tồn tại");
            }
            a.apartmentCode = req.apartmentCode().trim();
        }
        a.updatedAt = LocalDateTime.now();
        apartmentRepository.save(a);
        auditService.log(user.id(), "Cập nhật căn hộ", "APARTMENT", a.id, "Cập nhật " + a.apartmentCode);
        return viewService.apartmentView(a);
    }

    @PatchMapping("/apartments/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> apartmentStatus(@AuthenticationPrincipal AuthUser user,
                                               @PathVariable Long id, @RequestBody StatusRequest req) {
        Apartment a = apartmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        if (req.status() == null || req.status().equals(a.status)) {
            return viewService.apartmentView(a);
        }
        String old = a.status;
        a.status = req.status();
        a.updatedAt = LocalDateTime.now();
        apartmentRepository.save(a);
        historyRepository.save(history(a, old, a.status, req.reason(), user.id()));
        auditService.log(user.id(), "Đổi trạng thái căn hộ", "APARTMENT", a.id,
                old + " -> " + a.status);
        return viewService.apartmentView(a);
    }

    private ApartmentStatusHistory history(Apartment a, String oldStatus, String newStatus,
                                           String reason, Long userId) {
        ApartmentStatusHistory h = new ApartmentStatusHistory();
        h.apartmentId = a.id;
        h.oldStatus = oldStatus;
        h.newStatus = newStatus;
        h.reason = reason;
        h.changedBy = userId;
        h.changedAt = LocalDateTime.now();
        return h;
    }
}
