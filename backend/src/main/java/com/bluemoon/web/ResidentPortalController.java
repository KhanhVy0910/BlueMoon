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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/resident")
@PreAuthorize("hasRole('RESIDENT')")
public class ResidentPortalController {
    private final ResidentRepository residentRepository;
    private final ResidentApartmentRelationRepository relationRepository;
    private final HouseholdRepository householdRepository;
    private final ApartmentRepository apartmentRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentAllocationRepository allocationRepository;
    private final MaintenanceRequestRepository maintenanceRepository;
    private final AnnouncementRepository announcementRepository;
    private final AnnouncementRecipientRepository recipientRepository;
    private final VehicleRepository vehicleRepository;
    private final VehicleRegistrationRepository registrationRepository;
    private final AccessCardRepository cardRepository;
    private final CardAssignmentRepository assignmentRepository;
    private final UserAccountRepository userRepository;
    private final CardRequestRepository cardRequestRepository;
    private final UserNotificationRepository notificationRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public ResidentPortalController(ResidentRepository residentRepository,
                                    ResidentApartmentRelationRepository relationRepository,
                                    HouseholdRepository householdRepository,
                                    ApartmentRepository apartmentRepository,
                                    InvoiceRepository invoiceRepository,
                                    InvoiceItemRepository invoiceItemRepository,
                                    PaymentRepository paymentRepository,
                                    PaymentAllocationRepository allocationRepository,
                                    MaintenanceRequestRepository maintenanceRepository,
                                    AnnouncementRepository announcementRepository,
                                    AnnouncementRecipientRepository recipientRepository,
                                    VehicleRepository vehicleRepository,
                                    VehicleRegistrationRepository registrationRepository,
                                    AccessCardRepository cardRepository,
                                    CardAssignmentRepository assignmentRepository,
                                    UserAccountRepository userRepository,
                                    CardRequestRepository cardRequestRepository,
                                    UserNotificationRepository notificationRepository,
                                    ViewService viewService, AuditService auditService) {
        this.residentRepository = residentRepository;
        this.relationRepository = relationRepository;
        this.householdRepository = householdRepository;
        this.apartmentRepository = apartmentRepository;
        this.invoiceRepository = invoiceRepository;
        this.invoiceItemRepository = invoiceItemRepository;
        this.paymentRepository = paymentRepository;
        this.allocationRepository = allocationRepository;
        this.maintenanceRepository = maintenanceRepository;
        this.announcementRepository = announcementRepository;
        this.recipientRepository = recipientRepository;
        this.vehicleRepository = vehicleRepository;
        this.registrationRepository = registrationRepository;
        this.cardRepository = cardRepository;
        this.assignmentRepository = assignmentRepository;
        this.userRepository = userRepository;
        this.cardRequestRepository = cardRequestRepository;
        this.notificationRepository = notificationRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record MaintenanceCreate(String title, String description, String category,
                                    Long apartmentId, String locationText) {
    }

    public record VehicleCreate(String licensePlate, String vehicleType, String brand, String color) {
    }

    public record CardRequestCreate(Long vehicleRegistrationId, String note) {
    }

    public record ProfileUpdate(String fullName, String phone, String email) {
    }

    @GetMapping("/home")
    public Map<String, Object> home(@AuthenticationPrincipal AuthUser user) {
        Resident resident = requireResident(user);
        Set<Apartment> apartments = relatedApartments(resident);
        BigDecimal debt = BigDecimal.ZERO;
        int openInvoices = 0;
        for (Apartment a : apartments) {
            debt = debt.add(viewService.apartmentDebt(a.id));
            openInvoices += (int) invoiceRepository.findByApartmentIdOrderByCreatedAtDesc(a.id).stream()
                    .filter(i -> !"CANCELLED".equals(i.status) && !"PAID".equals(i.status)).count();
        }
        long openRequests = maintenanceRepository.findByReportedByOrderByCreatedAtDesc(user.id()).stream()
                .filter(r -> !"COMPLETED".equals(r.status) && !"CANCELLED".equals(r.status)).count();
        long unreadAnnouncements = recipientRepository.countByIdUserIdAndReadAtIsNull(user.id());
        long vehicles = registrationRepository.findByResidentId(resident.id).stream()
                .filter(r -> "ACTIVE".equals(r.status)).count();
        return Common.map(
                "resident", viewService.residentView(resident),
                "apartments", apartments.stream().map(a -> residentApartmentView(a, resident)).toList(),
                "debt", debt, "openInvoices", openInvoices,
                "openRequests", openRequests, "unreadAnnouncements", unreadAnnouncements,
                "vehicles", vehicles);
    }

    @GetMapping("/apartments")
    public List<Map<String, Object>> apartments(@AuthenticationPrincipal AuthUser user) {
        Resident resident = requireResident(user);
        return relatedApartments(resident).stream().map(a -> residentApartmentView(a, resident)).toList();
    }

    @GetMapping("/invoices")
    public List<Map<String, Object>> invoices(@AuthenticationPrincipal AuthUser user) {
        Set<Long> apartmentIds = apartmentIds(requireResident(user));
        List<Map<String, Object>> result = new ArrayList<>();
        for (Long apartmentId : apartmentIds) {
            for (Invoice invoice : invoiceRepository.findByApartmentIdOrderByCreatedAtDesc(apartmentId)) {
                if ("DRAFT".equals(invoice.status) || "CANCELLED".equals(invoice.status)) continue;
                result.add(viewService.invoiceView(invoice));
            }
        }
        result.sort((a, b) -> String.valueOf(b.get("createdAt")).compareTo(String.valueOf(a.get("createdAt"))));
        return result;
    }

    @GetMapping("/invoices/{id}")
    public Map<String, Object> invoice(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Resident resident = requireResident(user);
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hóa đơn"));
        if (!apartmentIds(resident).contains(invoice.apartmentId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem hóa đơn này");
        }
        Map<String, Object> view = viewService.invoiceView(invoice);
        view.put("items", invoiceItemRepository.findByInvoiceId(id).stream()
                .map(viewService::invoiceItemView).toList());
        return view;
    }

    @GetMapping("/payments")
    public List<Map<String, Object>> payments(@AuthenticationPrincipal AuthUser user) {
        Resident resident = requireResident(user);
        Set<Long> invoiceIds = new LinkedHashSet<>();
        for (Long apartmentId : apartmentIds(resident)) {
            invoiceRepository.findByApartmentIdOrderByCreatedAtDesc(apartmentId)
                    .forEach(i -> invoiceIds.add(i.id));
        }
        List<Map<String, Object>> result = new ArrayList<>();
        for (Payment payment : paymentRepository.findAllByOrderByCreatedAtDesc()) {
            boolean related = allocationRepository.findByIdPaymentId(payment.id).stream()
                    .anyMatch(a -> invoiceIds.contains(a.id.invoiceId));
            if (related) {
                result.add(viewService.paymentView(payment));
            }
        }
        return result;
    }

    @GetMapping("/maintenance")
    public List<Map<String, Object>> maintenance(@AuthenticationPrincipal AuthUser user) {
        return maintenanceRepository.findByReportedByOrderByCreatedAtDesc(user.id()).stream()
                .map(viewService::maintenanceView).toList();
    }

    @PostMapping("/maintenance")
    public Map<String, Object> createMaintenance(@AuthenticationPrincipal AuthUser user,
                                                 @RequestBody MaintenanceCreate req) {
        Resident resident = requireResident(user);
        if (req.title() == null || req.title().isBlank() || req.category() == null
                || req.locationText() == null || req.locationText().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập tiêu đề, loại sự cố và vị trí");
        }
        if (req.apartmentId() != null && !apartmentIds(resident).contains(req.apartmentId())) {
            throw ApiException.forbidden("Bạn không có quyền gửi yêu cầu cho căn hộ này");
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
        auditService.log(user.id(), "Gửi yêu cầu bảo trì", "MAINTENANCE", r.id, r.title);
        return viewService.maintenanceView(r);
    }

    @GetMapping("/announcements")
    public List<Map<String, Object>> announcements(@AuthenticationPrincipal AuthUser user) {
        List<Map<String, Object>> result = new ArrayList<>();
        for (AnnouncementRecipient recipient : recipientRepository.findByIdUserId(user.id())) {
            Announcement a = announcementRepository.findById(recipient.id.announcementId).orElse(null);
            if (a == null || !"PUBLISHED".equals(a.status)) continue;
            Map<String, Object> view = viewService.announcementView(a, false);
            view.put("readAt", recipient.readAt);
            view.put("isRead", recipient.readAt != null);
            result.add(view);
        }
        return result;
    }

    @PostMapping("/announcements/{id}/read")
    public Map<String, Object> markRead(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        AnnouncementRecipient recipient = recipientRepository
                .findByIdAnnouncementIdAndIdUserId(id, user.id())
                .orElseThrow(() -> ApiException.notFound("Bạn không có thông báo này"));
        if (recipient.readAt == null) {
            recipient.readAt = LocalDateTime.now();
            recipientRepository.save(recipient);
        }
        return Common.map("message", "Đã đánh dấu đã đọc");
    }

    @GetMapping("/vehicles")
    public List<Map<String, Object>> vehicles(@AuthenticationPrincipal AuthUser user) {
        Resident resident = requireResident(user);
        return registrationRepository.findByResidentId(resident.id).stream()
                .map(viewService::vehicleRegistrationView).toList();
    }

    @PostMapping("/vehicles")
    public Map<String, Object> registerVehicle(@AuthenticationPrincipal AuthUser user,
                                               @RequestBody VehicleCreate req) {
        Resident resident = requireResident(user);
        Set<Long> apartmentIds = apartmentIds(resident);
        if (apartmentIds.isEmpty()) {
            throw ApiException.badRequest("Bạn chưa được gắn với căn hộ nào");
        }
        if (req.licensePlate() == null || req.licensePlate().isBlank() || req.vehicleType() == null) {
            throw ApiException.badRequest("Vui lòng nhập biển số và loại xe");
        }
        String plate = req.licensePlate().trim().toUpperCase();
        Vehicle vehicle = vehicleRepository.findByLicensePlateIgnoreCase(plate).orElseGet(() -> {
            Vehicle v = new Vehicle();
            v.licensePlate = plate;
            v.vehicleType = req.vehicleType();
            v.brand = req.brand();
            v.color = req.color();
            return vehicleRepository.save(v);
        });
        if (registrationRepository.findFirstByVehicleIdAndStatusIn(
                vehicle.id, List.of("PENDING", "ACTIVE")).isPresent()) {
            throw ApiException.conflict("Xe đang có đăng ký chờ duyệt hoặc đang hoạt động");
        }
        VehicleRegistration r = new VehicleRegistration();
        r.vehicleId = vehicle.id;
        r.residentId = resident.id;
        r.apartmentId = apartmentIds.iterator().next();
        r.startDate = LocalDate.now();
        r.status = "PENDING";
        r.createdBy = user.id();
        registrationRepository.save(r);
        auditService.log(user.id(), "Đăng ký phương tiện", "VEHICLE_REGISTRATION", r.id, "Đăng ký xe " + plate);
        return viewService.vehicleRegistrationView(r);
    }

    @GetMapping("/cards")
    public List<Map<String, Object>> cards(@AuthenticationPrincipal AuthUser user) {
        Resident resident = requireResident(user);
        return assignmentRepository.findByResidentId(resident.id).stream()
                .map(viewService::cardAssignmentView).toList();
    }

    @GetMapping("/card-requests")
    public List<Map<String, Object>> cardRequests(@AuthenticationPrincipal AuthUser user) {
        Resident resident = requireResident(user);
        return cardRequestRepository.findByResidentIdOrderByCreatedAtDesc(resident.id).stream()
                .map(viewService::cardRequestView).toList();
    }

    @PostMapping("/card-requests")
    public Map<String, Object> createCardRequest(@AuthenticationPrincipal AuthUser user,
                                                 @RequestBody CardRequestCreate req) {
        Resident resident = requireResident(user);
        if (req.vehicleRegistrationId() == null) {
            throw ApiException.badRequest("Vui lòng chọn xe cần đăng ký thẻ gửi xe");
        }
        VehicleRegistration registration = registrationRepository.findById(req.vehicleRegistrationId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đăng ký xe"));
        if (!resident.id.equals(registration.residentId)) {
            throw ApiException.badRequest("Xe không thuộc tài khoản của bạn");
        }
        if (!"ACTIVE".equals(registration.status)) {
            throw ApiException.badRequest("Xe chưa được duyệt hoặc không còn hiệu lực");
        }
        if (cardRequestRepository.findFirstByVehicleRegistrationIdAndStatusIn(
                registration.id, List.of("PENDING", "APPROVED")).isPresent()) {
            throw ApiException.conflict("Xe đã có yêu cầu thẻ gửi xe đang xử lý hoặc đã được duyệt");
        }
        if (assignmentRepository.findFirstByVehicleRegistrationIdAndEndedAtIsNull(registration.id).isPresent()) {
            throw ApiException.conflict("Xe đã được cấp thẻ gửi xe");
        }
        CardRequest request = new CardRequest();
        request.residentId = resident.id;
        request.apartmentId = registration.apartmentId;
        request.vehicleRegistrationId = registration.id;
        request.usageType = "PARKING";
        request.status = "PENDING";
        request.note = req.note() == null || req.note().isBlank() ? null : req.note().trim();
        request.updatedAt = LocalDateTime.now();
        cardRequestRepository.save(request);
        auditService.log(user.id(), "Gửi yêu cầu thẻ gửi xe", "CARD_REQUEST", request.id,
                "Yêu cầu thẻ gửi xe " + registration.id);
        return viewService.cardRequestView(request);
    }

    @GetMapping("/notifications")
    public List<Map<String, Object>> notifications(@AuthenticationPrincipal AuthUser user) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.id()).stream()
                .map(n -> Common.map("id", n.id, "title", n.title, "content", n.content,
                        "type", n.type, "link", n.link, "readAt", n.readAt, "createdAt", n.createdAt))
                .toList();
    }

    @PatchMapping("/notifications/{id}/read")
    public Map<String, Object> markNotificationRead(@AuthenticationPrincipal AuthUser user,
                                                    @PathVariable Long id) {
        UserNotification notification = notificationRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        if (!user.id().equals(notification.userId)) {
            throw ApiException.notFound("Không tìm thấy thông báo");
        }
        if (notification.readAt == null) {
            notification.readAt = LocalDateTime.now();
            notificationRepository.save(notification);
        }
        return Common.map("id", notification.id, "readAt", notification.readAt);
    }

    @PostMapping("/notifications/read-all")
    public Map<String, Object> markAllNotificationsRead(@AuthenticationPrincipal AuthUser user) {
        List<UserNotification> unread = notificationRepository.findByUserIdAndReadAtIsNullOrderByCreatedAtDesc(user.id());
        LocalDateTime now = LocalDateTime.now();
        for (UserNotification notification : unread) {
            notification.readAt = now;
        }
        notificationRepository.saveAll(unread);
        return Common.map("message", "Đã đánh dấu tất cả thông báo là đã đọc", "count", unread.size());
    }

    @GetMapping("/profile")
    public Map<String, Object> profile(@AuthenticationPrincipal AuthUser user) {
        Resident resident = requireResident(user);
        UserAccount account = userRepository.findById(user.id()).orElse(null);
        return Common.map("resident", viewService.residentView(resident),
                "user", account == null ? null : viewService.userView(account));
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(@AuthenticationPrincipal AuthUser user,
                                             @RequestBody ProfileUpdate req) {
        Resident resident = requireResident(user);
        if (req.fullName() != null && !req.fullName().isBlank()) resident.fullName = req.fullName().trim();
        if (req.phone() != null) resident.phone = req.phone();
        if (req.email() != null) resident.email = req.email();
        resident.updatedAt = LocalDateTime.now();
        residentRepository.save(resident);
        UserAccount account = userRepository.findById(user.id()).orElse(null);
        if (account != null) {
            if (req.fullName() != null && !req.fullName().isBlank()) account.fullName = req.fullName().trim();
            if (req.phone() != null) account.phone = req.phone();
            if (req.email() != null && !req.email().isBlank()
                    && !req.email().equalsIgnoreCase(account.email)
                    && !userRepository.existsByEmailIgnoreCase(req.email())) {
                account.email = req.email();
            }
            account.updatedAt = LocalDateTime.now();
            userRepository.save(account);
        }
        auditService.log(user.id(), "Cập nhật hồ sơ cư dân", "RESIDENT", resident.id, "Cập nhật hồ sơ");
        return Common.map("resident", viewService.residentView(resident));
    }

    private Resident requireResident(AuthUser user) {
        return residentRepository.findByUserId(user.id())
                .orElseThrow(() -> ApiException.forbidden("Tài khoản chưa được liên kết với hồ sơ cư dân"));
    }

    private Set<Apartment> relatedApartments(Resident resident) {
        java.util.Map<Long, Apartment> unique = new java.util.LinkedHashMap<>();
        if (resident.householdId != null) {
            householdRepository.findById(resident.householdId)
                    .flatMap(h -> apartmentRepository.findById(h.apartmentId))
                    .ifPresent(apartment -> unique.put(apartment.id, apartment));
        }
        for (ResidentApartmentRelation rel : relationRepository.findByResidentIdAndStatus(resident.id, "ACTIVE")) {
            apartmentRepository.findById(rel.apartmentId)
                    .ifPresent(apartment -> unique.putIfAbsent(apartment.id, apartment));
        }
        return new LinkedHashSet<>(unique.values());
    }

    private Map<String, Object> residentApartmentView(Apartment apartment, Resident resident) {
        Map<String, Object> view = new java.util.LinkedHashMap<>(viewService.apartmentView(apartment));
        Household activeHousehold = householdRepository
                .findByApartmentIdAndStatus(apartment.id, "ACTIVE").orElse(null);
        boolean inHousehold = activeHousehold != null
                && resident.householdId != null
                && resident.householdId.equals(activeHousehold.id);
        boolean isHead = inHousehold && "HEAD".equals(resident.relationshipToHead);
        ResidentApartmentRelation relation = relationRepository
                .findByResidentIdAndStatus(resident.id, "ACTIVE").stream()
                .filter(item -> apartment.id.equals(item.apartmentId))
                .findFirst().orElse(null);
        boolean tenantRelation = relation != null && "TENANT".equals(relation.relationshipType);
        boolean isLiving = "ACTIVE".equals(resident.status) && (inHousehold || tenantRelation);
        view.put("relationType", relation == null ? null : relation.relationshipType);
        view.put("isHead", isHead);
        view.put("isLiving", isLiving);
        return view;
    }

    private Set<Long> apartmentIds(Resident resident) {
        Set<Long> ids = new LinkedHashSet<>();
        relatedApartments(resident).forEach(a -> ids.add(a.id));
        return ids;
    }
}
