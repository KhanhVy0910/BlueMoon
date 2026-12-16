package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.NotificationService;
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
    private final HouseholdRepository householdRepository;
    private final ApartmentRepository apartmentRepository;
    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final CardRequestRepository cardRequestRepository;
    private final NotificationService notificationService;
    private final ViewService viewService;
    private final AuditService auditService;

    public OperationsController(VehicleRepository vehicleRepository,
                                VehicleRegistrationRepository registrationRepository,
                                AccessCardRepository cardRepository,
                                CardAssignmentRepository assignmentRepository,
                                MaintenanceRequestRepository maintenanceRepository,
                                ResidentRepository residentRepository,
                                HouseholdRepository householdRepository,
                                ApartmentRepository apartmentRepository,
                                UserAccountRepository userRepository,
                                RoleRepository roleRepository,
                                CardRequestRepository cardRequestRepository,
                                NotificationService notificationService,
                                ViewService viewService, AuditService auditService) {
        this.roleRepository = roleRepository;
        this.vehicleRepository = vehicleRepository;
        this.registrationRepository = registrationRepository;
        this.cardRepository = cardRepository;
        this.assignmentRepository = assignmentRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.residentRepository = residentRepository;
        this.householdRepository = householdRepository;
        this.apartmentRepository = apartmentRepository;
        this.userRepository = userRepository;
        this.cardRequestRepository = cardRequestRepository;
        this.notificationService = notificationService;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record VehicleRequest(String licensePlate, String vehicleType, String brand, String color,
                                  Long apartmentId, Long residentId) {
    }

    public record RejectRequest(String reason) {
    }

    public record RegistrationRequest(Long vehicleId, Long residentId, Long apartmentId,
                                      LocalDate startDate, String note) {
    }

    public record AccessCardRequest(String cardCode, String status, String cardType, String note) {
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
        if (req.apartmentId() == null) {
            throw ApiException.badRequest("Vui lòng chọn tòa nhà, tầng và căn hộ cho xe");
        }
        Apartment apartment = apartmentRepository.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        Resident owner = resolveOwner(apartment, req.residentId());
        if (owner == null) {
            throw ApiException.badRequest("Căn hộ chưa có cư dân để gắn xe");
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
        createActiveRegistration(v, owner, apartment, user.id(), null);
        auditService.log(user.id(), "Thêm phương tiện", "VEHICLE", v.id, "Thêm xe " + v.licensePlate + " căn hộ " + apartment.apartmentCode);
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
        if (req.apartmentId() != null) {
            Apartment apartment = apartmentRepository.findById(req.apartmentId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
            Resident owner = resolveOwner(apartment, req.residentId());
            if (owner == null) {
                throw ApiException.badRequest("Căn hộ chưa có cư dân để gắn xe");
            }
            VehicleRegistration registration = registrationRepository
                    .findFirstByVehicleIdAndStatusIn(v.id, List.of("ACTIVE", "PENDING")).orElse(null);
            if (registration != null) {
                if ("ACTIVE".equals(registration.status)
                        && registration.apartmentId != null
                        && !registration.apartmentId.equals(apartment.id)
                        && assignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(registration.id).isPresent()) {
                    throw ApiException.conflict("Xe đang có thẻ gửi xe, vui lòng thu hồi thẻ trước khi đổi căn hộ");
                }
                registration.apartmentId = apartment.id;
                registration.residentId = owner.id;
                registration.updatedAt = LocalDateTime.now();
                registrationRepository.save(registration);
            } else {
                createActiveRegistration(v, owner, apartment, user.id(), null);
            }
        }
        v.updatedAt = LocalDateTime.now();
        vehicleRepository.save(v);
        auditService.log(user.id(), "Cập nhật phương tiện", "VEHICLE", v.id, "Cập nhật xe " + v.licensePlate);
        return viewService.vehicleView(v);
    }

    private VehicleRegistration createActiveRegistration(Vehicle vehicle, Resident owner, Apartment apartment,
                                                         Long actorId, String note) {
        VehicleRegistration registration = new VehicleRegistration();
        registration.vehicleId = vehicle.id;
        registration.residentId = owner.id;
        registration.apartmentId = apartment.id;
        registration.startDate = LocalDate.now();
        registration.status = "ACTIVE";
        registration.createdBy = actorId;
        registration.approvedBy = actorId;
        registration.approvedAt = LocalDateTime.now();
        registration.note = note;
        registrationRepository.save(registration);
        return registration;
    }

    private Resident resolveOwner(Apartment apartment, Long residentId) {
        if (residentId != null) {
            return residentRepository.findById(residentId)
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        }
        return primaryResident(apartment);
    }

    private Resident primaryResident(Apartment apartment) {
        Household household = householdRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").orElse(null);
        if (household == null) return null;
        List<Resident> members = residentRepository.findByHouseholdId(household.id);
        for (Resident member : members) {
            if ("HEAD".equals(member.relationshipToHead)) return member;
        }
        for (Resident member : members) {
            if ("ACTIVE".equals(member.status)) return member;
        }
        return members.isEmpty() ? null : members.get(0);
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
        registrationRepository.findFirstByVehicleIdAndStatusIn(
                req.vehicleId(), List.of("PENDING", "ACTIVE")).ifPresent(r -> {
            throw ApiException.conflict("Xe đang có đăng ký chờ duyệt hoặc đang hoạt động");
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
        registrationRepository.findByVehicleIdAndStatus(r.vehicleId, "ACTIVE").ifPresent(other -> {
            if (!other.id.equals(r.id)) {
                throw ApiException.conflict("Xe đã có đăng ký đang hoạt động");
            }
        });
        r.status = "ACTIVE";
        r.approvedBy = user.id();
        r.approvedAt = LocalDateTime.now();
        r.rejectionReason = null;
        r.updatedAt = LocalDateTime.now();
        registrationRepository.save(r);
        auditService.log(user.id(), "Duyệt đăng ký phương tiện", "VEHICLE_REGISTRATION", r.id, "Đã duyệt");
        notificationService.notifyResident(r.residentId, "Đăng ký xe thành công",
                "Yêu cầu đăng ký xe của bạn đã được duyệt và có hiệu lực.", "VEHICLE", "/resident/vehicles");
        return viewService.vehicleRegistrationView(r);
    }

    @PatchMapping("/vehicle-registrations/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> rejectRegistration(@AuthenticationPrincipal AuthUser user,
                                                  @PathVariable Long id,
                                                  @RequestBody(required = false) RejectRequest req) {
        VehicleRegistration r = registrationRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký"));
        if (!"PENDING".equals(r.status)) {
            throw ApiException.badRequest("Chỉ có thể từ chối đăng ký đang chờ duyệt");
        }
        String reason = req == null || req.reason() == null || req.reason().isBlank()
                ? "Không đáp ứng điều kiện đăng ký" : req.reason().trim();
        r.status = "REJECTED";
        r.rejectionReason = reason;
        r.endDate = LocalDate.now();
        r.approvedBy = user.id();
        r.approvedAt = LocalDateTime.now();
        r.updatedAt = LocalDateTime.now();
        registrationRepository.save(r);
        auditService.log(user.id(), "Từ chối đăng ký phương tiện", "VEHICLE_REGISTRATION", r.id, reason);
        notificationService.notifyResident(r.residentId, "Yêu cầu đăng ký xe bị từ chối",
                "Lý do: " + reason, "VEHICLE", "/resident/vehicles");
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
        assignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(r.id).ifPresent(a -> {
            a.endedAt = LocalDateTime.now();
            a.endReason = "CANCELLED";
            a.endedBy = user.id();
            a.updatedAt = LocalDateTime.now();
            assignmentRepository.save(a);
            cardRepository.findById(a.cardId).ifPresent(card -> {
                card.status = "AVAILABLE";
                card.updatedAt = LocalDateTime.now();
                cardRepository.save(card);
            });
        });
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
    public Map<String, Object> createCard(@AuthenticationPrincipal AuthUser user, @RequestBody AccessCardRequest req) {
        if (req.cardCode() == null || req.cardCode().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập mã thẻ");
        }
        if (cardRepository.existsByCardCodeIgnoreCase(req.cardCode())) {
            throw ApiException.conflict("Mã thẻ đã tồn tại");
        }
        AccessCard card = new AccessCard();
        card.cardCode = req.cardCode().trim();
        card.status = req.status() == null ? "AVAILABLE" : req.status();
        card.cardType = normalizeCardType(req.cardType());
        card.note = req.note();
        cardRepository.save(card);
        auditService.log(user.id(), "Tạo thẻ", "ACCESS_CARD", card.id, "Tạo thẻ " + card.cardCode);
        return viewService.cardView(card);
    }

    private String normalizeCardType(String value) {
        if (value == null || value.isBlank()) return "ELEVATOR";
        if (!List.of("ELEVATOR", "VEHICLE").contains(value)) {
            throw ApiException.badRequest("Loại thẻ không hợp lệ");
        }
        return value;
    }

    @PutMapping("/access-cards/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateCard(@AuthenticationPrincipal AuthUser user,
                                          @PathVariable Long id, @RequestBody AccessCardRequest req) {
        AccessCard card = cardRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thẻ"));
        if (req.status() != null) card.status = req.status();
        if (req.cardType() != null && !req.cardType().isBlank()) {
            String nextType = normalizeCardType(req.cardType());
            CardAssignment current = assignmentRepository.findFirstByCardIdAndEndedAtIsNull(card.id).orElse(null);
            if (current != null) {
                boolean requiresVehicle = "PARKING".equals(current.usageType) || "MULTI_PURPOSE".equals(current.usageType);
                boolean vehicleCard = "VEHICLE".equals(nextType);
                if (vehicleCard != requiresVehicle) {
                    throw ApiException.badRequest("Không thể đổi loại thẻ khi thẻ đang được sử dụng không tương thích");
                }
            }
            card.cardType = nextType;
        }
        if (req.note() != null) card.note = req.note();
        card.updatedAt = LocalDateTime.now();
        cardRepository.save(card);
        auditService.log(user.id(), "Cập nhật thẻ", "ACCESS_CARD", card.id, "Cập nhật thẻ " + card.cardCode);
        return viewService.cardView(card);
    }

    // ---------- Card capacity & requests ----------
    @GetMapping("/access-cards/capacity")
    public Map<String, Object> cardCapacity(@RequestParam Long apartmentId) {
        Apartment apartment = apartmentRepository.findById(apartmentId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        int elevatorLimit = elevatorLimit(apartment);
        int vehicleLimit = registrationRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").size();
        Resident primary = primaryResident(apartment);
        return Common.map(
                "apartmentId", apartment.id, "apartmentCode", apartment.apartmentCode,
                "elevatorLimit", elevatorLimit,
                "elevatorUsed", activeCardCount(apartment.id, false),
                "vehicleLimit", vehicleLimit,
                "vehicleUsed", activeCardCount(apartment.id, true),
                "primaryResidentId", primary == null ? null : primary.id,
                "primaryResidentName", primary == null ? "" : primary.fullName);
    }

    private int elevatorLimit(Apartment apartment) {
        Household household = householdRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").orElse(null);
        if (household == null) return 0;
        return (int) residentRepository.findByHouseholdId(household.id).stream()
                .filter(resident -> "ACTIVE".equals(resident.status) || "HEAD".equals(resident.relationshipToHead))
                .map(resident -> resident.id)
                .distinct()
                .count();
    }

    private long activeCardCount(Long apartmentId, boolean vehicleCard) {
        return assignmentRepository.findByApartmentId(apartmentId).stream()
                .filter(assignment -> assignment.endedAt == null)
                .filter(assignment -> {
                    AccessCard card = cardRepository.findById(assignment.cardId).orElse(null);
                    boolean cardIsVehicle = card != null
                            ? "VEHICLE".equals(card.cardType)
                            : ("PARKING".equals(assignment.usageType) || "MULTI_PURPOSE".equals(assignment.usageType));
                    return cardIsVehicle == vehicleCard;
                })
                .count();
    }

    @GetMapping("/card-requests")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> cardRequests(@RequestParam(required = false) String status) {
        return cardRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(request -> status == null || status.isBlank() || status.equals(request.status))
                .map(viewService::cardRequestView).toList();
    }

    @PatchMapping("/card-requests/{id}/approve")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> approveCardRequest(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        CardRequest request = cardRequestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu thẻ"));
        if (!"PENDING".equals(request.status)) {
            throw ApiException.badRequest("Chỉ có thể duyệt yêu cầu đang chờ");
        }
        Apartment apartment = apartmentRepository.findById(request.apartmentId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        VehicleRegistration registration = registrationRepository.findById(request.vehicleRegistrationId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký phương tiện"));
        if (!"ACTIVE".equals(registration.status)) {
            throw ApiException.badRequest("Đăng ký phương tiện không còn hiệu lực");
        }
        if (!apartment.id.equals(registration.apartmentId)) {
            throw ApiException.badRequest("Xe không còn thuộc căn hộ của yêu cầu");
        }
        if (assignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(registration.id).isPresent()) {
            throw ApiException.conflict("Xe đã được cấp thẻ gửi xe");
        }
        int vehicleLimit = registrationRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").size();
        long used = activeCardCount(apartment.id, true);
        if (used >= vehicleLimit) {
            throw ApiException.conflict("Căn hộ đã dùng hết số thẻ gửi xe (" + used + "/" + vehicleLimit + ")");
        }
        AccessCard card = cardRepository.findFirstByCardTypeAndStatusOrderByCardCodeAsc("VEHICLE", "AVAILABLE")
                .orElseThrow(() -> ApiException.conflict("Kho không còn thẻ xe trống. Vui lòng nhập thêm thẻ vào kho trước khi duyệt."));
        Resident resident = residentRepository.findById(registration.residentId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        CardAssignment assignment = issueCard(card, apartment, "PARKING", registration, resident, user.id(), request.note);
        request.status = "APPROVED";
        request.assignmentId = assignment.id;
        request.approvedBy = user.id();
        request.approvedAt = LocalDateTime.now();
        request.updatedAt = LocalDateTime.now();
        cardRequestRepository.save(request);
        auditService.log(user.id(), "Duyệt yêu cầu thẻ gửi xe", "CARD_REQUEST", request.id,
                "Cấp thẻ " + card.cardCode + " cho xe " + registration.id);
        notificationService.notifyResident(request.residentId, "Yêu cầu thẻ gửi xe đã được duyệt",
                "Yêu cầu thẻ gửi xe của bạn đã được duyệt. Hệ thống đang hoàn thành thẻ vật lý.",
                "CARD", "/resident/cards");
        return viewService.cardRequestView(request);
    }

    @PatchMapping("/card-requests/{id}/reject")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> rejectCardRequest(@AuthenticationPrincipal AuthUser user,
                                                 @PathVariable Long id,
                                                 @RequestBody(required = false) RejectRequest req) {
        CardRequest request = cardRequestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu thẻ"));
        if (!"PENDING".equals(request.status)) {
            throw ApiException.badRequest("Chỉ có thể từ chối yêu cầu đang chờ");
        }
        String reason = req == null || req.reason() == null || req.reason().isBlank()
                ? "Không đáp ứng điều kiện cấp thẻ" : req.reason().trim();
        request.status = "REJECTED";
        request.rejectionReason = reason;
        request.approvedBy = user.id();
        request.approvedAt = LocalDateTime.now();
        request.updatedAt = LocalDateTime.now();
        cardRequestRepository.save(request);
        auditService.log(user.id(), "Từ chối yêu cầu thẻ gửi xe", "CARD_REQUEST", request.id, reason);
        notificationService.notifyResident(request.residentId, "Yêu cầu thẻ gửi xe bị từ chối",
                "Lý do: " + reason, "CARD", "/resident/cards");
        return viewService.cardRequestView(request);
    }

    // ---------- Card assignments ----------
    @GetMapping("/card-assignments")
    public List<Map<String, Object>> assignments(@RequestParam(required = false) String fulfillmentStatus) {
        return assignmentRepository.findAllByOrderByIssuedAtDesc().stream()
                .filter(assignment -> fulfillmentStatus == null || fulfillmentStatus.isBlank()
                        || fulfillmentStatus.equals(assignment.fulfillmentStatus))
                .map(viewService::cardAssignmentView).toList();
    }

    @PostMapping("/card-assignments")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createAssignment(@AuthenticationPrincipal AuthUser user,
                                                @RequestBody AssignmentRequest req) {
        if (req.cardId() == null || req.apartmentId() == null) {
            throw ApiException.badRequest("Vui lòng chọn thẻ và căn hộ");
        }
        AccessCard card = cardRepository.findById(req.cardId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thẻ"));
        if (!"AVAILABLE".equals(card.status)) {
            throw ApiException.conflict("Thẻ không ở trạng thái sẵn sàng cấp");
        }
        if (assignmentRepository.findFirstByCardIdAndEndedAtIsNull(card.id).isPresent()) {
            throw ApiException.conflict("Thẻ đang được cấp cho người khác");
        }
        Apartment apartment = apartmentRepository.findById(req.apartmentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy căn hộ"));
        boolean vehicleCard = "VEHICLE".equals(card.cardType);
        String usageType;
        Resident resident;
        VehicleRegistration registration = null;
        if (vehicleCard) {
            usageType = req.usageType() == null || req.usageType().isBlank() ? "PARKING" : req.usageType();
            if (!List.of("PARKING", "MULTI_PURPOSE").contains(usageType)) {
                throw ApiException.badRequest("Thẻ xe chỉ có thể phân với mục đích gửi xe");
            }
            if (req.vehicleRegistrationId() == null) {
                throw ApiException.badRequest("Thẻ gửi xe cần gắn với xe đăng ký của căn hộ");
            }
            registration = registrationRepository.findById(req.vehicleRegistrationId())
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký phương tiện"));
            if (!"ACTIVE".equals(registration.status)) {
                throw ApiException.badRequest("Xe chưa được duyệt đăng ký");
            }
            if (!apartment.id.equals(registration.apartmentId)) {
                throw ApiException.badRequest("Xe không thuộc căn hộ đã chọn");
            }
            if (assignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(registration.id).isPresent()) {
                throw ApiException.conflict("Xe đã được cấp thẻ gửi xe");
            }
            int vehicleLimit = registrationRepository.findByApartmentIdAndStatus(apartment.id, "ACTIVE").size();
            long used = activeCardCount(apartment.id, true);
            if (used >= vehicleLimit) {
                throw ApiException.conflict("Căn hộ đã dùng hết số thẻ gửi xe (" + used + "/" + vehicleLimit + ")");
            }
            resident = residentRepository.findById(registration.residentId)
                    .orElseThrow(() -> ApiException.notFound("Không tìm thấy cư dân"));
        } else {
            usageType = "ELEVATOR";
            resident = primaryResident(apartment);
            if (resident == null) {
                throw ApiException.badRequest("Căn hộ chưa có cư dân để cấp thẻ thang máy");
            }
            int limit = elevatorLimit(apartment);
            long used = activeCardCount(apartment.id, false);
            if (used >= limit) {
                throw ApiException.conflict("Căn hộ đã dùng hết số thẻ thang máy (" + used + "/" + limit + ")");
            }
        }
        CardAssignment assignment = issueCard(card, apartment, usageType, registration, resident, user.id(), req.note());
        auditService.log(user.id(), "Cấp thẻ", "CARD_ASSIGNMENT", assignment.id, "Cấp thẻ " + card.cardCode);
        return viewService.cardAssignmentView(assignment);
    }

    private CardAssignment issueCard(AccessCard card, Apartment apartment, String usageType,
                                     VehicleRegistration registration, Resident resident, Long actorId, String note) {
        CardAssignment assignment = new CardAssignment();
        assignment.cardId = card.id;
        assignment.residentId = resident.id;
        assignment.apartmentId = apartment.id;
        assignment.usageType = usageType;
        assignment.vehicleRegistrationId = registration == null ? null : registration.id;
        assignment.issuedBy = actorId;
        assignment.note = note;
        assignment.fulfillmentStatus = "PENDING_PHYSICAL";
        assignmentRepository.save(assignment);
        card.status = "ACTIVE";
        card.updatedAt = LocalDateTime.now();
        cardRepository.save(card);
        return assignment;
    }

    @PatchMapping("/card-assignments/{id}/physical-complete")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> markPhysicalComplete(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        CardAssignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phân thẻ"));
        if (assignment.endedAt != null) {
            throw ApiException.badRequest("Phân thẻ đã kết thúc");
        }
        if (!"PENDING_PHYSICAL".equals(assignment.fulfillmentStatus)) {
            throw ApiException.badRequest("Phân thẻ không ở trạng thái chờ xác nhận thẻ vật lý");
        }
        assignment.fulfillmentStatus = "READY_FOR_PICKUP";
        assignment.physicalConfirmedBy = user.id();
        assignment.physicalConfirmedAt = LocalDateTime.now();
        assignment.updatedAt = LocalDateTime.now();
        assignmentRepository.save(assignment);
        auditService.log(user.id(), "Xác nhận thẻ vật lý hoàn thành", "CARD_ASSIGNMENT", assignment.id,
                "Thẻ sẵn sàng nhận");
        notificationService.notifyResident(assignment.residentId, "Thẻ đã sẵn sàng",
                "Thẻ của bạn đã được hoàn thành. Vui lòng đến phòng kế toán để nhận thẻ.",
                "CARD", "/resident/cards");
        return viewService.cardAssignmentView(assignment);
    }

    @PatchMapping("/card-assignments/{id}/deliver")
    @PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
    public Map<String, Object> markCardDelivered(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        CardAssignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy phân thẻ"));
        if (assignment.endedAt != null) {
            throw ApiException.badRequest("Phân thẻ đã kết thúc");
        }
        if (!"READY_FOR_PICKUP".equals(assignment.fulfillmentStatus)) {
            throw ApiException.badRequest("Thẻ chưa sẵn sàng để giao");
        }
        assignment.fulfillmentStatus = "ACTIVE";
        assignment.deliveredBy = user.id();
        assignment.deliveredAt = LocalDateTime.now();
        assignment.updatedAt = LocalDateTime.now();
        assignmentRepository.save(assignment);
        auditService.log(user.id(), "Xác nhận đã giao thẻ", "CARD_ASSIGNMENT", assignment.id, "Đã giao thẻ");
        notificationService.notifyResident(assignment.residentId, "Đã giao thẻ",
                "Thẻ của bạn đã được giao thành công.", "CARD", "/resident/cards");
        return viewService.cardAssignmentView(assignment);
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
        a.fulfillmentStatus = "CANCELLED";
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
