package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PropertyController {
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;
    private final InvoiceRepository invoiceRepository;
    private final VehicleRepository vehicleRepository;
    private final MaintenanceRequestRepository requestRepository;
    private final FacilityRepository facilityRepository;
    private final AuditLogRepository auditLogRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public PropertyController(BuildingRepository buildingRepository, FloorRepository floorRepository,
                              ApartmentRepository apartmentRepository, ResidentRepository residentRepository,
                              InvoiceRepository invoiceRepository, VehicleRepository vehicleRepository,
                              MaintenanceRequestRepository requestRepository, FacilityRepository facilityRepository,
                              AuditLogRepository auditLogRepository, ViewService viewService, AuditService auditService) {
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
        this.invoiceRepository = invoiceRepository;
        this.vehicleRepository = vehicleRepository;
        this.requestRepository = requestRepository;
        this.facilityRepository = facilityRepository;
        this.auditLogRepository = auditLogRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record BuildingRequest(String code, String name, String address, String status) {
    }

    public record FloorRequest(Long buildingId, Integer floorNumber, String name, String status) {
    }

    public record ApartmentRequest(String code, Long buildingId, Long floorId, BigDecimal area,
                                   String type, String status, Long ownerId) {
    }

    @GetMapping("/buildings")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public List<Map<String, Object>> buildings(@RequestParam(required = false) String search,
                                               @RequestParam(required = false) String status) {
        return buildingRepository.findAll().stream()
                .filter(b -> status == null || status.isBlank() || status.equals(b.status))
                .filter(b -> search == null || search.isBlank()
                        || b.code.toLowerCase().contains(search.toLowerCase())
                        || b.name.toLowerCase().contains(search.toLowerCase()))
                .sorted(Comparator.comparing(b -> b.code))
                .map(viewService::buildingStats)
                .toList();
    }

    @GetMapping("/buildings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public Map<String, Object> buildingDetail(@PathVariable Long id) {
        Building b = buildingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        Map<String, Object> result = viewService.buildingStats(b);
        List<Map<String, Object>> floors = floorRepository.findByBuildingIdOrderByFloorNumberAsc(id).stream()
                .map(this::floorView).toList();
        result.put("floorList", floors);
        result.put("apartmentList", apartmentRepository.findByBuildingId(id).stream()
                .sorted(Comparator.comparing(a -> a.code)).map(viewService::apartmentView).toList());
        result.put("facilityList", facilityRepository.findByBuildingId(id).stream()
                .map(viewService::facilityView).toList());
        List<Apartment> buildingApartments = apartmentRepository.findByBuildingId(id);
        List<Long> apartmentIds = buildingApartments.stream().map(a -> a.id).toList();
        List<Invoice> invoices = invoiceRepository.findAll().stream()
                .filter(i -> apartmentIds.contains(i.apartmentId))
                .filter(i -> !"CANCELLED".equals(i.status))
                .sorted(Comparator.comparing((Invoice i) -> i.issuedAt).reversed())
                .toList();
        BigDecimal invoiced = invoices.stream().map(i -> Common.nz(i.totalAmount))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paid = invoices.stream().map(i -> Common.nz(i.paidAmount))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long overdueCount = invoices.stream()
                .filter(i -> Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0)
                .filter(i -> Common.overdueDays(i.dueDate) > 0).count();
        result.put("finance", Common.map("invoiced", invoiced, "paid", paid,
                "debt", invoiced.subtract(paid).max(BigDecimal.ZERO),
                "invoiceCount", invoices.size(), "overdueCount", overdueCount));
        result.put("invoiceList", invoices.stream().limit(50).map(viewService::invoiceView).toList());
        return result;
    }

    @PostMapping("/buildings")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> createBuilding(@RequestBody BuildingRequest request,
                                              @AuthenticationPrincipal AuthUser user) {
        validateBuilding(request, null);
        Building b = new Building();
        b.code = request.code().trim().toUpperCase();
        b.name = request.name().trim();
        b.address = request.address();
        b.status = request.status() == null ? "ACTIVE" : request.status();
        b.createdAt = java.time.LocalDateTime.now();
        buildingRepository.save(b);
        auditService.log(user.username(), "Thêm tòa nhà", "BUILDING", b.id, "Tạo tòa nhà " + b.name);
        return viewService.buildingStats(b);
    }

    @PutMapping("/buildings/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> updateBuilding(@PathVariable Long id, @RequestBody BuildingRequest request,
                                              @AuthenticationPrincipal AuthUser user) {
        Building b = buildingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        validateBuilding(request, id);
        b.code = request.code().trim().toUpperCase();
        b.name = request.name().trim();
        b.address = request.address();
        if (request.status() != null) b.status = request.status();
        buildingRepository.save(b);
        auditService.log(user.username(), "Cập nhật tòa nhà", "BUILDING", b.id, "Cập nhật " + b.name);
        return viewService.buildingStats(b);
    }

    @PatchMapping("/buildings/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> buildingStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                                              @AuthenticationPrincipal AuthUser user) {
        Building b = buildingRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tòa nhà"));
        String status = body.getOrDefault("status", "ACTIVE");
        b.status = status;
        buildingRepository.save(b);
        auditService.log(user.username(), "Đổi trạng thái tòa nhà", "BUILDING", b.id, "Trạng thái: " + status);
        return viewService.buildingStats(b);
    }

    private void validateBuilding(BuildingRequest request, Long excludeId) {
        if (request.code() == null || request.code().isBlank() || request.name() == null || request.name().isBlank()) {
            throw ApiException.badRequest("Mã và tên tòa nhà không được để trống");
        }
        buildingRepository.findAll().stream()
                .filter(b -> !b.id.equals(excludeId))
                .filter(b -> b.code.equalsIgnoreCase(request.code().trim()))
                .findFirst().ifPresent(b -> {
                    throw ApiException.conflict("Mã tòa nhà đã tồn tại");
                });
    }

    @GetMapping("/floors")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public List<Map<String, Object>> floors(@RequestParam(required = false) Long buildingId) {
        List<Floor> floors = buildingId == null ? floorRepository.findAll() : floorRepository.findByBuildingIdOrderByFloorNumberAsc(buildingId);
        return floors.stream()
                .sorted(Comparator.comparing((Floor f) -> f.buildingId).thenComparing(f -> f.floorNumber))
                .map(this::floorView).toList();
    }

    private Map<String, Object> floorView(Floor f) {
        Building b = buildingRepository.findById(f.buildingId).orElse(null);
        List<Apartment> apartments = apartmentRepository.findByFloorId(f.id);
        long occupied = apartments.stream().filter(a -> "OCCUPIED".equals(a.status)).count();
        return Common.map("id", f.id, "buildingId", f.buildingId,
                "buildingCode", b == null ? "" : b.code, "buildingName", b == null ? "" : b.name,
                "floorNumber", f.floorNumber, "name", f.name, "status", f.status,
                "apartmentCount", apartments.size(), "occupied", occupied);
    }

    @PostMapping("/floors")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> createFloor(@RequestBody FloorRequest request, @AuthenticationPrincipal AuthUser user) {
        validateFloor(request, null);
        Floor f = new Floor();
        f.buildingId = request.buildingId();
        f.floorNumber = request.floorNumber();
        f.name = request.name() == null ? "Tầng " + request.floorNumber() : request.name();
        f.status = request.status() == null ? "ACTIVE" : request.status();
        floorRepository.save(f);
        auditService.log(user.username(), "Thêm tầng", "FLOOR", f.id,
                "Tạo " + f.name + " cho tòa nhà " + request.buildingId());
        return floorView(f);
    }

    @PutMapping("/floors/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> updateFloor(@PathVariable Long id, @RequestBody FloorRequest request,
                                           @AuthenticationPrincipal AuthUser user) {
        Floor f = floorRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tầng"));
        validateFloor(request, id);
        f.buildingId = request.buildingId();
        f.floorNumber = request.floorNumber();
        f.name = request.name() == null ? "Tầng " + request.floorNumber() : request.name();
        if (request.status() != null) f.status = request.status();
        floorRepository.save(f);
        auditService.log(user.username(), "Cập nhật tầng", "FLOOR", f.id, "Cập nhật " + f.name);
        return floorView(f);
    }

    private void validateFloor(FloorRequest request, Long excludeId) {
        if (request.buildingId() == null || request.floorNumber() == null) {
            throw ApiException.badRequest("Vui lòng chọn tòa nhà và số tầng");
        }
        buildingRepository.findById(request.buildingId())
                .orElseThrow(() -> ApiException.badRequest("Tòa nhà không tồn tại"));
        floorRepository.findAll().stream()
                .filter(f -> !f.id.equals(excludeId))
                .filter(f -> f.buildingId.equals(request.buildingId()) && f.floorNumber.equals(request.floorNumber()))
                .findFirst().ifPresent(f -> {
                    throw ApiException.conflict("Tầng này đã tồn tại trong tòa nhà");
                });
    }

    @GetMapping("/apartments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public List<Map<String, Object>> apartments(@RequestParam(required = false) Long buildingId,
                                                @RequestParam(required = false) Long floorId,
                                                @RequestParam(required = false) String status,
                                                @RequestParam(required = false) String search) {
        return apartmentRepository.findAll().stream()
                .filter(a -> buildingId == null || buildingId.equals(a.buildingId))
                .filter(a -> floorId == null || floorId.equals(a.floorId))
                .filter(a -> status == null || status.isBlank() || status.equals(a.status))
                .filter(a -> search == null || search.isBlank() || a.code.toLowerCase().contains(search.toLowerCase()))
                .sorted(Comparator.comparing(a -> a.code))
                .map(viewService::apartmentView).toList();
    }

    @GetMapping("/apartments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public Map<String, Object> apartmentDetail(@PathVariable Long id) {
        Apartment a = apartmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        Map<String, Object> result = viewService.apartmentView(a);
        List<Map<String, Object>> residents = residentRepository.findByApartmentId(id).stream()
                .map(viewService::residentView).toList();
        result.put("residentList", residents);
        result.put("invoiceList", invoiceRepository.findByApartmentIdOrderByIssuedAtDesc(id).stream()
                .map(viewService::invoiceView).toList());
        result.put("vehicleList", vehicleRepository.findByApartmentId(id).stream()
                .map(viewService::vehicleView).toList());
        result.put("requestList", requestRepository.findByApartmentIdOrderByCreatedAtDesc(id).stream()
                .map(viewService::requestView).toList());
        result.put("history", auditLogRepository
                .findByEntityTypeAndEntityIdOrderByCreatedAtDesc("APARTMENT", String.valueOf(id)));
        return result;
    }

    @PostMapping("/apartments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> createApartment(@RequestBody ApartmentRequest request,
                                               @AuthenticationPrincipal AuthUser user) {
        validateApartment(request, null);
        Apartment a = new Apartment();
        applyApartment(a, request);
        apartmentRepository.save(a);
        auditService.log(user.username(), "Thêm căn hộ", "APARTMENT", a.id, "Tạo căn hộ " + a.code);
        return viewService.apartmentView(a);
    }

    @PutMapping("/apartments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> updateApartment(@PathVariable Long id, @RequestBody ApartmentRequest request,
                                               @AuthenticationPrincipal AuthUser user) {
        Apartment a = apartmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        validateApartment(request, id);
        if ("VACANT".equals(request.status()) && residentRepository.countByApartmentIdAndStatus(id, "ACTIVE") > 0) {
            throw ApiException.badRequest("Không thể chuyển căn hộ sang trạng thái trống khi vẫn còn cư dân cư trú");
        }
        applyApartment(a, request);
        apartmentRepository.save(a);
        auditService.log(user.username(), "Cập nhật căn hộ", "APARTMENT", a.id, "Cập nhật " + a.code);
        return viewService.apartmentView(a);
    }

    @PatchMapping("/apartments/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> apartmentStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                                               @AuthenticationPrincipal AuthUser user) {
        Apartment a = apartmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        String status = body.getOrDefault("status", "VACANT");
        if ("VACANT".equals(status) && residentRepository.countByApartmentIdAndStatus(id, "ACTIVE") > 0) {
            throw ApiException.badRequest("Không thể chuyển căn hộ sang trạng thái trống khi vẫn còn cư dân cư trú");
        }
        a.status = status;
        apartmentRepository.save(a);
        auditService.log(user.username(), "Đổi trạng thái căn hộ", "APARTMENT", a.id, "Trạng thái: " + status);
        return viewService.apartmentView(a);
    }

    @PostMapping("/apartments/bulk")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> bulkCreate(@RequestBody List<ApartmentRequest> requests,
                                          @AuthenticationPrincipal AuthUser user) {
        List<Map<String, Object>> created = new ArrayList<>();
        int errors = 0;
        for (ApartmentRequest request : requests) {
            try {
                validateApartment(request, null);
                Apartment a = new Apartment();
                applyApartment(a, request);
                apartmentRepository.save(a);
                created.add(viewService.apartmentView(a));
            } catch (Exception e) {
                errors++;
            }
        }
        auditService.log(user.username(), "Nhập dữ liệu căn hộ", "APARTMENT", null,
                "Nhập " + created.size() + " căn hộ, " + errors + " dòng lỗi");
        return Common.map("created", created.size(), "errors", errors);
    }

    private void validateApartment(ApartmentRequest request, Long excludeId) {
        if (request.code() == null || request.code().isBlank() || request.buildingId() == null || request.floorId() == null) {
            throw ApiException.badRequest("Mã căn hộ, tòa nhà và tầng là bắt buộc");
        }
        if (request.area() == null || request.area().signum() <= 0) {
            throw ApiException.badRequest("Diện tích căn hộ phải lớn hơn 0");
        }
        apartmentRepository.findAll().stream()
                .filter(a -> !a.id.equals(excludeId))
                .filter(a -> a.code.equalsIgnoreCase(request.code().trim()))
                .findFirst().ifPresent(a -> {
                    throw ApiException.conflict("Mã căn hộ đã tồn tại");
                });
        Floor floor = floorRepository.findById(request.floorId())
                .orElseThrow(() -> ApiException.badRequest("Tầng không tồn tại"));
        if (!floor.buildingId.equals(request.buildingId())) {
            throw ApiException.badRequest("Tầng không thuộc tòa nhà đã chọn");
        }
    }

    private void applyApartment(Apartment a, ApartmentRequest request) {
        a.code = request.code().trim().toUpperCase();
        a.buildingId = request.buildingId();
        a.floorId = request.floorId();
        a.area = request.area();
        a.type = request.type() == null ? "2 phòng ngủ" : request.type();
        a.status = request.status() == null ? "VACANT" : request.status();
        a.ownerId = request.ownerId();
    }
}
