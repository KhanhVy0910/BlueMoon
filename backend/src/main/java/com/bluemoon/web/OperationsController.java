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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class OperationsController {
    private final VehicleRepository vehicleRepository;
    private final VisitorRepository visitorRepository;
    private final FacilityRepository facilityRepository;
    private final MaintenanceScheduleRepository scheduleRepository;
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final UserAccountRepository userAccountRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public OperationsController(VehicleRepository vehicleRepository, VisitorRepository visitorRepository,
                                FacilityRepository facilityRepository, MaintenanceScheduleRepository scheduleRepository,
                                ApartmentRepository apartmentRepository, BuildingRepository buildingRepository,
                                UserAccountRepository userAccountRepository, ViewService viewService, AuditService auditService) {
        this.vehicleRepository = vehicleRepository;
        this.visitorRepository = visitorRepository;
        this.facilityRepository = facilityRepository;
        this.scheduleRepository = scheduleRepository;
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.userAccountRepository = userAccountRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record VehicleRequest(String plateNumber, String vehicleType, Long apartmentId, String ownerName,
                                 String cardCode, String slot, String registeredAt, String status) {
    }

    public record VisitorRequest(String visitorName, Long apartmentId, String registrantName, String expectedAt,
                                 String note) {
    }

    public record FacilityRequest(String code, String name, Long buildingId, String location, String installedAt,
                                  String lastCheckAt, String nextMaintenanceAt, String status, String manufacturer) {
    }

    public record ScheduleRequest(Long facilityId, String title, String scheduledAt, String assignedTo,
                                  String priority, String status) {
    }

    public record CompleteRequest(String result, BigDecimal cost, String materials) {
    }

    @GetMapping("/vehicles")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','SECURITY','TECHNICIAN')")
    public List<Map<String, Object>> vehicles(@RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) String type,
                                              @RequestParam(required = false) String status,
                                              @RequestParam(required = false) String search) {
        return vehicleRepository.findAll().stream()
                .filter(v -> buildingId == null || apartmentRepository.findById(v.apartmentId)
                        .map(a -> buildingId.equals(a.buildingId)).orElse(false))
                .filter(v -> type == null || type.isBlank() || type.equals(v.vehicleType))
                .filter(v -> status == null || status.isBlank() || status.equals(v.status))
                .filter(v -> search == null || search.isBlank()
                        || v.plateNumber.toLowerCase().contains(search.toLowerCase())
                        || (v.ownerName != null && v.ownerName.toLowerCase().contains(search.toLowerCase())))
                .sorted(Comparator.comparing((Vehicle v) -> v.registeredAt).reversed())
                .map(viewService::vehicleView).toList();
    }

    @PostMapping("/vehicles")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> createVehicle(@RequestBody VehicleRequest body, @AuthenticationPrincipal AuthUser user) {
        validateVehicle(body, null);
        Vehicle v = new Vehicle();
        applyVehicle(v, body);
        vehicleRepository.save(v);
        auditService.log(user.username(), "Đăng ký phương tiện", "VEHICLE", v.id, v.plateNumber);
        return viewService.vehicleView(v);
    }

    @PutMapping("/vehicles/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> updateVehicle(@PathVariable Long id, @RequestBody VehicleRequest body,
                                             @AuthenticationPrincipal AuthUser user) {
        Vehicle v = vehicleRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phương tiện"));
        validateVehicle(body, id);
        applyVehicle(v, body);
        vehicleRepository.save(v);
        auditService.log(user.username(), "Cập nhật phương tiện", "VEHICLE", v.id, v.plateNumber);
        return viewService.vehicleView(v);
    }

    @PatchMapping("/vehicles/{id}/end")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> endVehicle(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        Vehicle v = vehicleRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phương tiện"));
        v.status = "INACTIVE";
        vehicleRepository.save(v);
        auditService.log(user.username(), "Kết thúc đăng ký phương tiện", "VEHICLE", v.id, v.plateNumber);
        return viewService.vehicleView(v);
    }

    private void validateVehicle(VehicleRequest body, Long excludeId) {
        if (body.plateNumber() == null || body.plateNumber().isBlank() || body.apartmentId() == null) {
            throw ApiException.badRequest("Biển số và căn hộ là bắt buộc");
        }
        apartmentRepository.findById(body.apartmentId())
                .orElseThrow(() -> ApiException.badRequest("Căn hộ không tồn tại"));
        vehicleRepository.findAll().stream()
                .filter(v -> !v.id.equals(excludeId))
                .filter(v -> v.plateNumber.equalsIgnoreCase(body.plateNumber().trim()))
                .filter(v -> "ACTIVE".equals(v.status))
                .findFirst().ifPresent(v -> {
                    throw ApiException.conflict("Biển số đã được đăng ký và đang hoạt động");
                });
    }

    private void applyVehicle(Vehicle v, VehicleRequest body) {
        v.plateNumber = body.plateNumber().trim().toUpperCase();
        v.vehicleType = body.vehicleType() == null ? "MOTORBIKE" : body.vehicleType();
        v.apartmentId = body.apartmentId();
        v.ownerName = body.ownerName();
        v.cardCode = body.cardCode();
        v.slot = body.slot();
        v.registeredAt = body.registeredAt() == null || body.registeredAt().isBlank()
                ? LocalDate.now() : LocalDate.parse(body.registeredAt());
        v.status = body.status() == null ? "ACTIVE" : body.status();
    }

    @GetMapping("/visitors")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY','TECHNICIAN')")
    public List<Map<String, Object>> visitors(@RequestParam(required = false) Long buildingId,
                                              @RequestParam(required = false) String status,
                                              @RequestParam(required = false) String date,
                                              @RequestParam(required = false) String search) {
        LocalDate filterDate = Common.date(date);
        return visitorRepository.findAllByOrderByExpectedAtDesc().stream()
                .filter(v -> buildingId == null || apartmentRepository.findById(v.apartmentId)
                        .map(a -> buildingId.equals(a.buildingId)).orElse(false))
                .filter(v -> status == null || status.isBlank() || status.equals(v.status))
                .filter(v -> filterDate == null || v.expectedAt.toLocalDate().equals(filterDate))
                .filter(v -> search == null || search.isBlank()
                        || v.visitorName.toLowerCase().contains(search.toLowerCase())
                        || (v.registrantName != null && v.registrantName.toLowerCase().contains(search.toLowerCase())))
                .map(this::visitorView).toList();
    }

    private Map<String, Object> visitorView(Visitor v) {
        Apartment a = apartmentRepository.findById(v.apartmentId).orElse(null);
        Building b = a == null ? null : buildingRepository.findById(a.buildingId).orElse(null);
        return Common.map("id", v.id, "confirmationCode", "VIS-" + String.format("%05d", v.id),
                "visitorName", v.visitorName,
                "apartmentId", v.apartmentId, "apartmentCode", a == null ? "" : a.code,
                "buildingCode", b == null ? "" : b.code, "registrantName", v.registrantName,
                "expectedAt", v.expectedAt, "checkedInAt", v.checkedInAt, "checkedOutAt", v.checkedOutAt,
                "confirmedBy", v.confirmedBy, "status", v.status, "note", v.note, "createdAt", v.createdAt);
    }

    @PostMapping("/visitors")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> createVisitor(@RequestBody VisitorRequest body, @AuthenticationPrincipal AuthUser user) {
        validateVisitor(body);
        Visitor v = new Visitor();
        applyVisitor(v, body);
        visitorRepository.save(v);
        auditService.log(user.username(), "Đăng ký khách", "VISITOR", v.id, v.visitorName);
        return visitorView(v);
    }

    @PutMapping("/visitors/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> updateVisitor(@PathVariable Long id, @RequestBody VisitorRequest body,
                                             @AuthenticationPrincipal AuthUser user) {
        Visitor v = visitorRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lượt khách"));
        validateVisitor(body);
        applyVisitor(v, body);
        visitorRepository.save(v);
        auditService.log(user.username(), "Cập nhật khách", "VISITOR", v.id, v.visitorName);
        return visitorView(v);
    }

    @PatchMapping("/visitors/{id}/check-in")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> checkIn(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        Visitor v = visitorRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lượt khách"));
        if ("CHECKED_OUT".equals(v.status)) {
            throw ApiException.badRequest("Khách đã rời khỏi chung cư");
        }
        v.status = "CHECKED_IN";
        v.checkedInAt = LocalDateTime.now();
        v.confirmedBy = user.fullName();
        visitorRepository.save(v);
        auditService.log(user.username(), "Xác nhận khách vào", "VISITOR", v.id, v.visitorName);
        return visitorView(v);
    }

    @PatchMapping("/visitors/{id}/check-out")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> checkOut(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        Visitor v = visitorRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lượt khách"));
        if (!"CHECKED_IN".equals(v.status)) {
            throw ApiException.badRequest("Khách chưa được ghi nhận vào chung cư");
        }
        v.status = "CHECKED_OUT";
        v.checkedOutAt = LocalDateTime.now();
        if (v.confirmedBy == null) v.confirmedBy = user.fullName();
        visitorRepository.save(v);
        auditService.log(user.username(), "Xác nhận khách ra", "VISITOR", v.id, v.visitorName);
        return visitorView(v);
    }

    @PatchMapping("/visitors/{id}/expire")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','SECURITY')")
    public Map<String, Object> expireVisitor(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        Visitor v = visitorRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lượt khách"));
        v.status = "EXPIRED";
        visitorRepository.save(v);
        auditService.log(user.username(), "Hết hạn lượt khách", "VISITOR", v.id, v.visitorName);
        return visitorView(v);
    }

    private void validateVisitor(VisitorRequest body) {
        if (body.visitorName() == null || body.visitorName().isBlank() || body.apartmentId() == null
                || body.expectedAt() == null || body.expectedAt().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập tên khách, căn hộ và thời gian dự kiến");
        }
        apartmentRepository.findById(body.apartmentId())
                .orElseThrow(() -> ApiException.badRequest("Căn hộ không tồn tại"));
    }

    private void applyVisitor(Visitor v, VisitorRequest body) {
        v.visitorName = body.visitorName().trim();
        v.apartmentId = body.apartmentId();
        v.registrantName = body.registrantName();
        v.expectedAt = LocalDateTime.parse(body.expectedAt());
        v.note = body.note();
        if (v.status == null) v.status = "REGISTERED";
        if (v.createdAt == null) v.createdAt = LocalDateTime.now();
    }

    @GetMapping("/facilities")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN','ACCOUNTANT')")
    public List<Map<String, Object>> facilities(@RequestParam(required = false) Long buildingId,
                                                @RequestParam(required = false) String status,
                                                @RequestParam(required = false) String search) {
        return facilityRepository.findAll().stream()
                .filter(f -> buildingId == null || buildingId.equals(f.buildingId))
                .filter(f -> status == null || status.isBlank() || status.equals(f.status))
                .filter(f -> search == null || search.isBlank()
                        || f.name.toLowerCase().contains(search.toLowerCase())
                        || f.code.toLowerCase().contains(search.toLowerCase()))
                .sorted(Comparator.comparing(f -> f.code))
                .map(viewService::facilityView).toList();
    }

    @GetMapping("/facilities/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN','ACCOUNTANT')")
    public Map<String, Object> facility(@PathVariable Long id) {
        Facility f = facilityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài sản"));
        Map<String, Object> result = viewService.facilityView(f);
        result.put("scheduleList", scheduleRepository.findByFacilityIdOrderByScheduledAtDesc(id).stream()
                .map(viewService::scheduleView).toList());
        result.put("costTotal", scheduleRepository.findByFacilityIdOrderByScheduledAtDesc(id).stream()
                .map(s -> Common.nz(s.cost)).reduce(BigDecimal.ZERO, BigDecimal::add));
        return result;
    }

    @PostMapping("/facilities")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> createFacility(@RequestBody FacilityRequest body, @AuthenticationPrincipal AuthUser user) {
        validateFacility(body, null);
        Facility f = new Facility();
        applyFacility(f, body);
        facilityRepository.save(f);
        auditService.log(user.username(), "Thêm tài sản", "FACILITY", f.id, f.name);
        return viewService.facilityView(f);
    }

    @PutMapping("/facilities/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> updateFacility(@PathVariable Long id, @RequestBody FacilityRequest body,
                                              @AuthenticationPrincipal AuthUser user) {
        Facility f = facilityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài sản"));
        validateFacility(body, id);
        applyFacility(f, body);
        facilityRepository.save(f);
        auditService.log(user.username(), "Cập nhật tài sản", "FACILITY", f.id, f.name);
        return viewService.facilityView(f);
    }

    @PatchMapping("/facilities/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> facilityStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                                              @AuthenticationPrincipal AuthUser user) {
        Facility f = facilityRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài sản"));
        f.status = body.getOrDefault("status", "ACTIVE");
        facilityRepository.save(f);
        auditService.log(user.username(), "Đổi trạng thái tài sản", "FACILITY", f.id, "Trạng thái: " + f.status);
        return viewService.facilityView(f);
    }

    private void validateFacility(FacilityRequest body, Long excludeId) {
        if (body.code() == null || body.code().isBlank() || body.name() == null || body.name().isBlank()
                || body.buildingId() == null) {
            throw ApiException.badRequest("Mã, tên và tòa nhà của tài sản là bắt buộc");
        }
        buildingRepository.findById(body.buildingId())
                .orElseThrow(() -> ApiException.badRequest("Tòa nhà không tồn tại"));
        facilityRepository.findAll().stream()
                .filter(f -> !f.id.equals(excludeId))
                .filter(f -> f.code.equalsIgnoreCase(body.code().trim()))
                .findFirst().ifPresent(f -> {
                    throw ApiException.conflict("Mã tài sản đã tồn tại");
                });
    }

    private void applyFacility(Facility f, FacilityRequest body) {
        f.code = body.code().trim().toUpperCase();
        f.name = body.name().trim();
        f.buildingId = body.buildingId();
        f.location = body.location();
        f.installedAt = Common.date(body.installedAt());
        f.lastCheckAt = Common.date(body.lastCheckAt());
        f.nextMaintenanceAt = Common.date(body.nextMaintenanceAt());
        f.status = body.status() == null ? "ACTIVE" : body.status();
        f.manufacturer = body.manufacturer();
    }

    @GetMapping("/maintenance")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public List<Map<String, Object>> maintenance(@RequestParam(required = false) Long facilityId,
                                                 @RequestParam(required = false) Long buildingId,
                                                 @RequestParam(required = false) String status,
                                                 @RequestParam(required = false) String assignedTo,
                                                 @RequestParam(required = false) Boolean mine,
                                                 @AuthenticationPrincipal AuthUser user) {
        return scheduleRepository.findAll().stream()
                .filter(s -> facilityId == null || facilityId.equals(s.facilityId))
                .filter(s -> buildingId == null || facilityRepository.findById(s.facilityId)
                        .map(f -> buildingId.equals(f.buildingId)).orElse(false))
                .filter(s -> status == null || status.isBlank() || status.equals(s.status))
                .filter(s -> assignedTo == null || assignedTo.isBlank() || assignedTo.equals(s.assignedTo))
                .filter(s -> !"TECHNICIAN".equals(user.role()) || (s.assignedTo != null && s.assignedTo.equals(user.fullName())))
                .filter(s -> !Boolean.TRUE.equals(mine) || (s.assignedTo != null && s.assignedTo.equals(user.fullName())))
                .sorted(Comparator.comparing((MaintenanceSchedule s) -> s.scheduledAt))
                .map(viewService::scheduleView).toList();
    }

    @GetMapping("/maintenance/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> schedule(@PathVariable Long id) {
        MaintenanceSchedule s = scheduleRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lịch bảo trì"));
        return viewService.scheduleView(s);
    }

    @PostMapping("/maintenance")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> createSchedule(@RequestBody ScheduleRequest body, @AuthenticationPrincipal AuthUser user) {
        validateSchedule(body);
        MaintenanceSchedule s = new MaintenanceSchedule();
        applySchedule(s, body);
        scheduleRepository.save(s);
        auditService.log(user.username(), "Tạo lịch bảo trì", "MAINTENANCE", s.id, s.title);
        return viewService.scheduleView(s);
    }

    @PutMapping("/maintenance/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> updateSchedule(@PathVariable Long id, @RequestBody ScheduleRequest body,
                                              @AuthenticationPrincipal AuthUser user) {
        MaintenanceSchedule s = scheduleRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lịch bảo trì"));
        if ("TECHNICIAN".equals(user.role()) && (s.assignedTo == null || !s.assignedTo.equals(user.fullName()))) {
            throw ApiException.forbidden("Bạn chỉ có thể cập nhật công việc được giao cho mình");
        }
        validateSchedule(body);
        applySchedule(s, body);
        scheduleRepository.save(s);
        auditService.log(user.username(), "Cập nhật lịch bảo trì", "MAINTENANCE", s.id, s.title);
        return viewService.scheduleView(s);
    }

    @PatchMapping("/maintenance/{id}/complete")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> complete(@PathVariable Long id, @RequestBody CompleteRequest body,
                                        @AuthenticationPrincipal AuthUser user) {
        MaintenanceSchedule s = scheduleRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lịch bảo trì"));
        if ("TECHNICIAN".equals(user.role()) && (s.assignedTo == null || !s.assignedTo.equals(user.fullName()))) {
            throw ApiException.forbidden("Bạn chỉ có thể hoàn thành công việc được giao cho mình");
        }
        if (body.result() == null || body.result().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập kết quả kiểm tra");
        }
        s.status = "COMPLETED";
        s.result = body.result();
        s.cost = Common.nz(body.cost());
        s.materials = body.materials();
        s.completedAt = LocalDateTime.now();
        scheduleRepository.save(s);
        facilityRepository.findById(s.facilityId).ifPresent(f -> {
            f.lastCheckAt = LocalDate.now();
            f.nextMaintenanceAt = LocalDate.now().plusMonths(1);
            facilityRepository.save(f);
        });
        auditService.log(user.username(), "Hoàn thành bảo trì", "MAINTENANCE", s.id,
                "Chi phí: " + s.cost);
        return viewService.scheduleView(s);
    }

    @PatchMapping("/maintenance/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> scheduleStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                                              @AuthenticationPrincipal AuthUser user) {
        MaintenanceSchedule s = scheduleRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy lịch bảo trì"));
        if ("TECHNICIAN".equals(user.role()) && (s.assignedTo == null || !s.assignedTo.equals(user.fullName()))) {
            throw ApiException.forbidden("Bạn chỉ có thể cập nhật công việc được giao cho mình");
        }
        s.status = body.getOrDefault("status", s.status);
        scheduleRepository.save(s);
        auditService.log(user.username(), "Đổi trạng thái bảo trì", "MAINTENANCE", s.id, "Trạng thái: " + s.status);
        return viewService.scheduleView(s);
    }

    private void validateSchedule(ScheduleRequest body) {
        if (body.facilityId() == null || body.title() == null || body.title().isBlank()
                || body.scheduledAt() == null || body.scheduledAt().isBlank()) {
            throw ApiException.badRequest("Vui lòng chọn thiết bị, nhập tiêu đề và thời gian bảo trì");
        }
        facilityRepository.findById(body.facilityId())
                .orElseThrow(() -> ApiException.badRequest("Tài sản không tồn tại"));
    }

    private void applySchedule(MaintenanceSchedule s, ScheduleRequest body) {
        s.facilityId = body.facilityId();
        s.title = body.title().trim();
        s.scheduledAt = LocalDateTime.parse(body.scheduledAt());
        s.assignedTo = body.assignedTo();
        s.priority = body.priority() == null ? "NORMAL" : body.priority();
        s.status = body.status() == null ? "SCHEDULED" : body.status();
    }

    @GetMapping("/operations/technicians")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public List<Map<String, Object>> technicians() {
        return userAccountRepository.findAll().stream()
                .filter(u -> "TECHNICIAN".equals(u.role) && "ACTIVE".equals(u.status))
                .map(u -> Common.map("id", u.id, "name", u.fullName, "username", u.username))
                .toList();
    }
}
