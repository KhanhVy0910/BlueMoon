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
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class OperationsController {
    private final VehicleRepository vehicleRepository;
    private final VehicleRegistrationRepository registrationRepository;
    private final AccessCardRepository cardRepository;
    private final CardAssignmentRepository assignmentRepository;
    private final MaintenanceRequestRepository maintenanceRepository;
    private final ResidentRepository residentRepository;
    private final ApartmentRepository apartmentRepository;
    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public OperationsController(VehicleRepository vehicleRepository,
                                VehicleRegistrationRepository registrationRepository,
                                AccessCardRepository cardRepository,
                                CardAssignmentRepository assignmentRepository,
                                MaintenanceRequestRepository maintenanceRepository,
                                ResidentRepository residentRepository,
                                ApartmentRepository apartmentRepository,
                                UserAccountRepository userRepository,
                                RoleRepository roleRepository,
                                ViewService viewService, AuditService auditService) {
        this.roleRepository = roleRepository;
        this.vehicleRepository = vehicleRepository;
        this.registrationRepository = registrationRepository;
        this.cardRepository = cardRepository;
        this.assignmentRepository = assignmentRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.residentRepository = residentRepository;
        this.apartmentRepository = apartmentRepository;
        this.userRepository = userRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record VehicleRequest(String licensePlate, String vehicleType, String brand, String color) {
    }

    public record RegistrationRequest(Long vehicleId, Long residentId, Long apartmentId,
                                      LocalDate startDate, String note) {
    }

    public record CardRequest(String cardCode, String status, String note) {
    }

    public record AssignmentRequest(Long cardId, Long residentId, Long apartmentId, String usageType,
                                    Long vehicleRegistrationId, String note) {
    }

    public record EndRequest(String endReason) {
    }

    public record MaintenanceRequestDto(String title, String description, String category,
                                        Long apartmentId, String locationText) {
    }

    public record AssignRequest(Long handledBy) {
    }

    public record StatusRequest(String status, String resolutionNote) {
    }

    // ---------- Vehicles ----------
    @GetMapping("/vehicles")
    public List<Map<String, Object>> vehicles(@RequestParam(required = false) String search) {
        return vehicleRepository.findAllByOrderByLicensePlateAsc().stream()
                .filter(v -> search == null || search.isBlank()
                        || v.licensePlate.toLowerCase().contains(search.toLowerCase()))
                .map(viewService::vehicleView).toList();
    }

    @PostMapping("/vehicles")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createVehicle(@AuthenticationPrincipal AuthUser user, @RequestBody VehicleRequest req) {
        if (req.licensePlate() == null || req.licensePlate().isBlank() || req.vehicleType() == null) {
            throw ApiException.badRequest("Vui lòng nhập biển số và loại xe");
        }
        String plate = req.licensePlate().trim().toUpperCase();
        if (vehicleRepository.existsByLicensePlateIgnoreCase(plate)) {
            throw ApiException.conflict("Biển số xe đã tồn tại");
        }
        Vehicle v = new Vehicle();
        v.licensePlate = plate;
        v.vehicleType = req.vehicleType();
        v.brand = req.brand();
        v.color = req.color();
        vehicleRepository.save(v);
        auditService.log(user.id(), "Thêm phương tiện", "VEHICLE", v.id, "Thêm xe " + v.licensePlate);
        return viewService.vehicleView(v);
    }

    @PutMapping("/vehicles/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateVehicle(@AuthenticationPrincipal AuthUser user,
                                             @PathVariable Long id, @RequestBody VehicleRequest req) {
        Vehicle v = vehicleRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phương tiện"));
        if (req.licensePlate() != null && !req.licensePlate().isBlank()) {
            String plate = req.licensePlate().trim().toUpperCase();
            if (!plate.equalsIgnoreCase(v.licensePlate) && vehicleRepository.existsByLicensePlateIgnoreCase(plate)) {
                throw ApiException.conflict("Biển số xe đã tồn tại");
            }
            v.licensePlate = plate;
        }
        if (req.vehicleType() != null) v.vehicleType = req.vehicleType();
        if (req.brand() != null) v.brand = req.brand();
        if (req.color() != null) v.color = req.color();
        v.updatedAt = LocalDateTime.now();
        vehicleRepository.save(v);
        auditService.log(user.id(), "Cập nhật phương tiện", "VEHICLE", v.id, "Cập nhật xe " + v.licensePlate);
        return viewService.vehicleView(v);
    }

    // ---------- Vehicle registrations ----------
    @GetMapping("/vehicle-registrations")
    public List<Map<String, Object>> registrations(@RequestParam(required = false) String status,
                                                   @RequestParam(required = false) Long apartmentId) {
        return registrationRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(r -> status == null || status.isBlank() || status.equals(r.status))
                .filter(r -> apartmentId == null || apartmentId.equals(r.apartmentId))
                .map(viewService::vehicleRegistrationView).toList();
    }

    @PostMapping("/vehicle-registrations")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createRegistration(@AuthenticationPrincipal AuthUser user,
                                                  @RequestBody RegistrationRequest req) {
        if (req.vehicleId() == null || req.residentId() == null || req.apartmentId() == null) {
            throw ApiException.badRequest("Vui lòng chọn xe, cư dân và căn hộ");
        }
        vehicleRepository.findById(req.vehicleId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phương tiện"));
        residentRepository.findById(req.residentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        apartmentRepository.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        registrationRepository.findByVehicleIdAndStatus(req.vehicleId(), "ACTIVE").ifPresent(r -> {
            throw ApiException.conflict("Xe đang có đăng ký hoạt động");
        });
        VehicleRegistration r = new VehicleRegistration();
        r.vehicleId = req.vehicleId();
        r.residentId = req.residentId();
        r.apartmentId = req.apartmentId();
        r.startDate = req.startDate() == null ? LocalDate.now() : req.startDate();
        r.status = "PENDING";
        r.createdBy = user.id();
        r.note = req.note();
        registrationRepository.save(r);
        auditService.log(user.id(), "Đăng ký phương tiện", "VEHICLE_REGISTRATION", r.id, "Đăng ký xe");
        return viewService.vehicleRegistrationView(r);
    }

    @PatchMapping("/vehicle-registrations/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> approveRegistration(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        VehicleRegistration r = registrationRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký"));
        if (!"PENDING".equals(r.status)) {
            throw ApiException.badRequest("Chỉ có thể duyệt đăng ký đang chờ");
        }
        r.status = "ACTIVE";
        r.approvedBy = user.id();
        r.approvedAt = LocalDateTime.now();
        r.updatedAt = LocalDateTime.now();
        registrationRepository.save(r);
        auditService.log(user.id(), "Duyệt đăng ký phương tiện", "VEHICLE_REGISTRATION", r.id, "Đã duyệt");
        return viewService.vehicleRegistrationView(r);
    }

    @PatchMapping("/vehicle-registrations/{id}/end")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> endRegistration(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        VehicleRegistration r = registrationRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký"));
        r.status = "ENDED";
        r.endDate = LocalDate.now();
        if (r.approvedBy == null) {
            r.approvedBy = user.id();
            r.approvedAt = LocalDateTime.now();
        }
        r.updatedAt = LocalDateTime.now();
        registrationRepository.save(r);
        auditService.log(user.id(), "Kết thúc đăng ký phương tiện", "VEHICLE_REGISTRATION", r.id, "Đã kết thúc");
        return viewService.vehicleRegistrationView(r);
    }

    // ---------- Access cards ----------
    @GetMapping("/access-cards")
    public List<Map<String, Object>> cards() {
        return cardRepository.findAllByOrderByCardCodeAsc().stream().map(viewService::cardView).toList();
    }

    @PostMapping("/access-cards")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createCard(@AuthenticationPrincipal AuthUser user, @RequestBody CardRequest req) {
        if (req.cardCode() == null || req.cardCode().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập mã thẻ");
        }
        if (cardRepository.existsByCardCodeIgnoreCase(req.cardCode())) {
            throw ApiException.conflict("Mã thẻ đã tồn tại");
        }
        AccessCard card = new AccessCard();
        card.cardCode = req.cardCode().trim();
        card.status = req.status() == null ? "AVAILABLE" : req.status();
        card.note = req.note();
        cardRepository.save(card);
        auditService.log(user.id(), "Tạo thẻ", "ACCESS_CARD", card.id, "Tạo thẻ " + card.cardCode);
        return viewService.cardView(card);
    }

    @PutMapping("/access-cards/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateCard(@AuthenticationPrincipal AuthUser user,
                                          @PathVariable Long id, @RequestBody CardRequest req) {
        AccessCard card = cardRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thẻ"));
        if (req.status() != null) card.status = req.status();
        if (req.note() != null) card.note = req.note();
        card.updatedAt = LocalDateTime.now();
        cardRepository.save(card);
        auditService.log(user.id(), "Cập nhật thẻ", "ACCESS_CARD", card.id, "Cập nhật thẻ " + card.cardCode);
        return viewService.cardView(card);
    }

    // ---------- Card assignments ----------
    @GetMapping("/card-assignments")
    public List<Map<String, Object>> assignments() {
        return assignmentRepository.findAllByOrderByIssuedAtDesc().stream()
                .map(viewService::cardAssignmentView).toList();
    }

    @PostMapping("/card-assignments")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createAssignment(@AuthenticationPrincipal AuthUser user,
                                                @RequestBody AssignmentRequest req) {
        if (req.cardId() == null || req.residentId() == null || req.apartmentId() == null
                || req.usageType() == null) {
            throw ApiException.badRequest("Vui lòng chọn thẻ, cư dân, căn hộ và mục đích sử dụng");
        }
        AccessCard card = cardRepository.findById(req.cardId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thẻ"));
        if (!"AVAILABLE".equals(card.status)) {
            throw ApiException.conflict("Thẻ không ở trạng thái sẵn sàng cấp");
        }
        if (assignmentRepository.findFirstByCardIdAndEndedAtIsNull(card.id).isPresent()) {
            throw ApiException.conflict("Thẻ đang được cấp cho người khác");
        }
        residentRepository.findById(req.residentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        apartmentRepository.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        boolean requiresVehicle = "PARKING".equals(req.usageType()) || "MULTI_PURPOSE".equals(req.usageType());
        if (requiresVehicle) {
            if (req.vehicleRegistrationId() == null) {
                throw ApiException.badRequest("Thẻ gửi xe cần gắn với đăng ký phương tiện");
            }
            VehicleRegistration vr = registrationRepository.findById(req.vehicleRegistrationId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký phương tiện"));
            if (!"ACTIVE".equals(vr.status)) {
                throw ApiException.badRequest("Đăng ký phương tiện chưa được duyệt");
            }
            if (assignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(vr.id).isPresent()) {
                throw ApiException.conflict("Đăng ký xe đã được cấp thẻ gửi xe");
            }
        }
        CardAssignment a = new CardAssignment();
        a.cardId = card.id;
        a.residentId = req.residentId();
        a.apartmentId = req.apartmentId();
        a.usageType = req.usageType();
        a.vehicleRegistrationId = requiresVehicle ? req.vehicleRegistrationId() : null;
        a.issuedBy = user.id();
        a.note = req.note();
        assignmentRepository.save(a);
        card.status = "ACTIVE";
        card.updatedAt = LocalDateTime.now();
        cardRepository.save(card);
        auditService.log(user.id(), "Cấp thẻ", "CARD_ASSIGNMENT", a.id, "Cấp thẻ " + card.cardCode);
        return viewService.cardAssignmentView(a);
    }

    @PatchMapping("/card-assignments/{id}/end")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> endAssignment(@AuthenticationPrincipal AuthUser user,
                                             @PathVariable Long id, @RequestBody EndRequest req) {
        CardAssignment a = assignmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phân thẻ"));
        if (a.endedAt != null) {
            throw ApiException.badRequest("Phân thẻ đã kết thúc");
        }
        String reason = req.endReason() == null ? "RETURNED" : req.endReason();
        if (!List.of("RETURNED", "LOST", "CANCELLED").contains(reason)) {
            throw ApiException.badRequest("Lý do kết thúc không hợp lệ");
        }
        a.endedAt = LocalDateTime.now();
        a.endReason = reason;
        a.endedBy = user.id();
        a.updatedAt = LocalDateTime.now();
        assignmentRepository.save(a);
        AccessCard card = cardRepository.findById(a.cardId).orElse(null);
        if (card != null) {
            card.status = "LOST".equals(reason) ? "LOST" : "AVAILABLE";
            card.updatedAt = LocalDateTime.now();
            cardRepository.save(card);
        }
        auditService.log(user.id(), "Kết thúc cấp thẻ", "CARD_ASSIGNMENT", a.id, reason);
        return viewService.cardAssignmentView(a);
    }

    // ---------- Maintenance ----------
    @GetMapping("/maintenance")
    public List<Map<String, Object>> maintenance(@RequestParam(required = false) String status,
                                                 @RequestParam(required = false) String search) {
        return maintenanceRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(r -> status == null || status.isBlank() || status.equals(r.status))
                .filter(r -> search == null || search.isBlank()
                        || r.title.toLowerCase().contains(search.toLowerCase()))
                .map(viewService::maintenanceView).toList();
    }

    @GetMapping("/maintenance/{id}")
    public Map<String, Object> maintenanceDetail(@PathVariable Long id) {
        MaintenanceRequest r = maintenanceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        return viewService.maintenanceView(r);
    }

    @PostMapping("/maintenance")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createMaintenance(@AuthenticationPrincipal AuthUser user,
                                                 @RequestBody MaintenanceRequestDto req) {
        if (req.title() == null || req.title().isBlank() || req.category() == null
                || req.locationText() == null || req.locationText().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập tiêu đề, loại sự cố và vị trí");
        }
        MaintenanceRequest r = new MaintenanceRequest();
        r.title = req.title().trim();
        r.description = req.description();
        r.category = req.category();
        r.apartmentId = req.apartmentId();
        r.locationText = req.locationText().trim();
        r.status = "PENDING";
        r.reportedBy = user.id();
        maintenanceRepository.save(r);
        auditService.log(user.id(), "Tạo yêu cầu bảo trì", "MAINTENANCE", r.id, r.title);
        return viewService.maintenanceView(r);
    }

    @PatchMapping("/maintenance/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> assignMaintenance(@AuthenticationPrincipal AuthUser user,
                                                 @PathVariable Long id, @RequestBody AssignRequest req) {
        MaintenanceRequest r = maintenanceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        if (req.handledBy() != null) {
            userRepository.findById(req.handledBy())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy người phụ trách"));
        }
        r.handledBy = req.handledBy();
        if ("PENDING".equals(r.status)) r.status = "IN_PROGRESS";
        r.updatedAt = LocalDateTime.now();
        maintenanceRepository.save(r);
        auditService.log(user.id(), "Phân công bảo trì", "MAINTENANCE", r.id, "Phân công xử lý");
        return viewService.maintenanceView(r);
    }

    @PatchMapping("/maintenance/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> maintenanceStatus(@AuthenticationPrincipal AuthUser user,
                                                 @PathVariable Long id, @RequestBody StatusRequest req) {
        MaintenanceRequest r = maintenanceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        if (req.status() == null) {
            throw ApiException.badRequest("Trạng thái không hợp lệ");
        }
        if ("COMPLETED".equals(req.status())) {
            r.status = "COMPLETED";
            r.completedAt = LocalDateTime.now();
        } else {
            r.status = req.status();
            r.completedAt = null;
        }
        if (req.resolutionNote() != null) r.resolutionNote = req.resolutionNote();
        r.updatedAt = LocalDateTime.now();
        maintenanceRepository.save(r);
        auditService.log(user.id(), "Cập nhật yêu cầu bảo trì", "MAINTENANCE", r.id, "Trạng thái: " + r.status);
        return viewService.maintenanceView(r);
    }

    @PatchMapping("/maintenance/{id}/complete")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> completeMaintenance(@AuthenticationPrincipal AuthUser user,
                                                   @PathVariable Long id, @RequestBody StatusRequest req) {
        MaintenanceRequest r = maintenanceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        r.status = "COMPLETED";
        r.completedAt = LocalDateTime.now();
        if (req.resolutionNote() != null) r.resolutionNote = req.resolutionNote();
        r.updatedAt = LocalDateTime.now();
        maintenanceRepository.save(r);
        auditService.log(user.id(), "Hoàn thành bảo trì", "MAINTENANCE", r.id, "Đã hoàn thành");
        return viewService.maintenanceView(r);
    }

    @GetMapping("/operations/technicians")
    public List<Map<String, Object>> technicians() {
        Long adminRoleId = roleRepository.findByCode("ADMIN").map(r -> r.id).orElse(-1L);
        return userRepository.findAllByOrderByIdAsc().stream()
                .filter(u -> adminRoleId.equals(u.roleId))
                .map(viewService::userView).toList();
    }
}
