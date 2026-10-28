package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.StorageService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/resident")
@PreAuthorize("hasRole('RESIDENT')")
public class ResidentPortalController {
    private final ResidentRepository residentRepository;
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final PaymentRepository paymentRepository;
    private final VehicleRepository vehicleRepository;
    private final VisitorRepository visitorRepository;
    private final MaintenanceRequestRepository requestRepository;
    private final RequestCommentRepository commentRepository;
    private final RequestAttachmentRepository attachmentRepository;
    private final AnnouncementRepository announcementRepository;
    private final AnnouncementReadRepository readRepository;
    private final FeedbackRepository feedbackRepository;
    private final UserAccountRepository userRepository;
    private final ViewService viewService;
    private final AuditService auditService;
    private final StorageService storageService;

    public ResidentPortalController(ResidentRepository residentRepository, ApartmentRepository apartmentRepository,
                                    BuildingRepository buildingRepository, InvoiceRepository invoiceRepository,
                                    InvoiceItemRepository invoiceItemRepository, PaymentRepository paymentRepository,
                                    VehicleRepository vehicleRepository, VisitorRepository visitorRepository,
                                    MaintenanceRequestRepository requestRepository,
                                    RequestCommentRepository commentRepository,
                                    RequestAttachmentRepository attachmentRepository,
                                    AnnouncementRepository announcementRepository,
                                    AnnouncementReadRepository readRepository, FeedbackRepository feedbackRepository,
                                    UserAccountRepository userRepository, ViewService viewService,
                                    AuditService auditService, StorageService storageService) {
        this.residentRepository = residentRepository;
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.invoiceRepository = invoiceRepository;
        this.invoiceItemRepository = invoiceItemRepository;
        this.paymentRepository = paymentRepository;
        this.vehicleRepository = vehicleRepository;
        this.visitorRepository = visitorRepository;
        this.requestRepository = requestRepository;
        this.commentRepository = commentRepository;
        this.attachmentRepository = attachmentRepository;
        this.announcementRepository = announcementRepository;
        this.readRepository = readRepository;
        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
        this.viewService = viewService;
        this.auditService = auditService;
        this.storageService = storageService;
    }

    public record RequestCreate(String title, String description, String category, String priority, String location) {
    }

    public record CommentCreate(String content) {
    }

    public record RatingCreate(Integer rating, String comment) {
    }

    public record VisitorCreate(String visitorName, String expectedAt, String note) {
    }

    public record VehicleCreate(String plateNumber, String vehicleType, String slot) {
    }

    public record ProfileUpdate(String fullName, String phone, String email) {
    }

    public record FeedbackCreate(String service, Integer rating, String content) {
    }

    @GetMapping("/home")
    public Map<String, Object> home(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        Apartment apartment = resident.apartmentId == null ? null
                : apartmentRepository.findById(resident.apartmentId).orElse(null);
        if (apartment == null) {
            return Common.map("resident", viewService.residentView(resident), "apartment", null);
        }
        List<Invoice> invoices = invoiceRepository.findByApartmentIdOrderByIssuedAtDesc(apartment.id).stream()
                .filter(i -> !"CANCELLED".equals(i.status)).toList();
        BigDecimal totalDue = invoices.stream()
                .map(i -> Common.nz(i.totalAmount).subtract(Common.nz(i.paidAmount)).max(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long unpaid = invoices.stream().filter(i -> Common.nz(i.totalAmount).compareTo(Common.nz(i.paidAmount)) > 0).count();
        List<MaintenanceRequest> requests = requestRepository
                .findByApartmentIdOrderByCreatedAtDesc(apartment.id);
        long processing = requests.stream().filter(r -> List.of("NEW", "RECEIVED", "PROCESSING").contains(r.status)).count();
        List<Announcement> announcements = eligibleAnnouncements(apartment);
        long unread = announcements.stream()
                .filter(a -> readRepository.findByAnnouncementIdAndResidentId(a.id, resident.id).isEmpty()).count();
        List<Map<String, Object>> announcementViews = announcements.stream().limit(4).map(a -> announcementView(a, resident.id)).toList();
        List<Payment> payments = paymentRepository.findByApartmentIdOrderByPaidAtDesc(apartment.id);
        List<Visitor> visitors = visitorRepository.findByApartmentIdOrderByExpectedAtDesc(apartment.id).stream()
                .filter(v -> !v.expectedAt.isBefore(LocalDateTime.now().minusDays(1)))
                .limit(4).toList();
        return Common.map(
                "resident", viewService.residentView(resident),
                "apartment", viewService.apartmentView(apartment),
                "totalDue", totalDue, "unpaidInvoices", unpaid,
                "processingRequests", processing, "unreadAnnouncements", unread,
                "latestInvoice", invoices.isEmpty() ? null : viewService.invoiceView(invoices.get(0)),
                "invoiceList", invoices.stream().limit(5).map(viewService::invoiceView).toList(),
                "paymentList", payments.stream().limit(5).map(viewService::paymentView).toList(),
                "requestList", requests.stream().limit(5).map(viewService::requestView).toList(),
                "announcementList", announcementViews,
                "visitorList", visitors.stream().map(this::visitorView).toList(),
                "vehicleList", vehicleRepository.findByApartmentId(apartment.id).stream()
                        .map(viewService::vehicleView).toList());
    }

    @GetMapping("/apartments")
    public Map<String, Object> apartments(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        Apartment apartment = apartmentRepository.findById(resident.apartmentId)
                .orElseThrow(() -> ApiException.notFound("TÃ i khoáº£n chÆ°a Ä‘Æ°á»£c liÃªn káº¿t vá»›i cÄƒn há»™"));
        Map<String, Object> result = viewService.apartmentView(apartment);
        result.put("residentList", residentRepository.findByApartmentId(apartment.id).stream()
                .map(viewService::residentView).toList());
        result.put("vehicleList", vehicleRepository.findByApartmentId(apartment.id).stream()
                .map(viewService::vehicleView).toList());
        result.put("history", residentRepository.findByApartmentId(apartment.id).stream()
                .map(viewService::residentView).toList());
        return result;
    }

    @GetMapping("/invoices")
    public List<Map<String, Object>> invoices(@AuthenticationPrincipal AuthUser user,
                                              @RequestParam(required = false) String status) {
        Resident resident = currentResident(user);
        return invoiceRepository.findByApartmentIdOrderByIssuedAtDesc(resident.apartmentId).stream()
                .filter(i -> status == null || status.isBlank() || status.equals(i.status))
                .filter(i -> !"DRAFT".equals(i.status))
                .map(viewService::invoiceView).toList();
    }

    @GetMapping("/invoices/{id}")
    public Map<String, Object> invoice(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Resident resident = currentResident(user);
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("KhÃ´ng tÃ¬m tháº¥y hÃ³a Ä‘Æ¡n"));
        if (!resident.apartmentId.equals(invoice.apartmentId)) {
            throw ApiException.forbidden("Báº¡n khÃ´ng cÃ³ quyá»n xem hÃ³a Ä‘Æ¡n cá»§a cÄƒn há»™ khÃ¡c");
        }
        Map<String, Object> result = viewService.invoiceView(invoice);
        result.put("items", invoiceItemRepository.findByInvoiceId(id).stream()
                .map(i -> Common.map("description", i.description, "quantity", i.quantity,
                        "unitPrice", i.unitPrice, "amount", i.amount)).toList());
        result.put("paymentList", paymentRepository.findByInvoiceIdOrderByPaidAtDesc(id).stream()
                .map(viewService::paymentView).toList());
        return result;
    }

    @GetMapping("/payments")
    public List<Map<String, Object>> payments(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        return paymentRepository.findByApartmentIdOrderByPaidAtDesc(resident.apartmentId).stream()
                .map(viewService::paymentView).toList();
    }

    @GetMapping("/requests")
    public List<Map<String, Object>> requests(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        return requestRepository.findByApartmentIdOrderByCreatedAtDesc(resident.apartmentId).stream()
                .map(viewService::requestView).toList();
    }

    @PostMapping("/requests")
    public Map<String, Object> createRequest(@AuthenticationPrincipal AuthUser user,
                                             @RequestBody RequestCreate body) {
        Resident resident = currentResident(user);
        if (body.title() == null || body.title().isBlank()) {
            throw ApiException.badRequest("Vui lÃ²ng nháº­p tiÃªu Ä‘á» pháº£n Ã¡nh");
        }
        MaintenanceRequest r = new MaintenanceRequest();
        r.code = nextRequestCode();
        r.title = body.title().trim();
        r.description = body.description();
        r.apartmentId = resident.apartmentId;
        r.createdBy = resident.id;
        r.residentName = resident.fullName;
        r.category = body.category() == null ? "KhÃ¡c" : body.category();
        r.priority = body.priority() == null ? "NORMAL" : body.priority();
        r.status = "NEW";
        r.location = body.location();
        r.createdAt = LocalDateTime.now();
        r.dueDate = LocalDateTime.now().plusDays("URGENT".equals(r.priority) ? 1 : 3);
        requestRepository.save(r);
        auditService.log(user.username(), "CÆ° dÃ¢n gá»­i pháº£n Ã¡nh", "REQUEST", r.id, r.title);
        return viewService.requestView(r);
    }

    @GetMapping("/requests/{id}")
    public Map<String, Object> request(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Resident resident = currentResident(user);
        MaintenanceRequest r = requestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("KhÃ´ng tÃ¬m tháº¥y yÃªu cáº§u"));
        if (!resident.apartmentId.equals(r.apartmentId)) {
            throw ApiException.forbidden("Báº¡n khÃ´ng cÃ³ quyá»n xem yÃªu cáº§u cá»§a cÄƒn há»™ khÃ¡c");
        }
        Map<String, Object> result = viewService.requestView(r);
        result.put("comments", commentRepository.findByRequestIdOrderByCreatedAtAsc(id).stream()
                .filter(c -> !c.internalNote)
                .map(c -> Common.map("id", c.id, "userName", c.userName, "content", c.content,
                        "createdAt", c.createdAt)).toList());
        result.put("attachments", attachmentRepository.findByRequestIdOrderByCreatedAtAsc(id).stream()
                .map(this::attachmentView).toList());
        return result;
    }

    @PostMapping("/requests/{id}/attachments")
    public Map<String, Object> uploadAttachment(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                                @RequestParam("file") MultipartFile file) {
        Resident resident = currentResident(user);
        MaintenanceRequest r = requestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
        if (!resident.apartmentId.equals(r.apartmentId)) {
            throw ApiException.forbidden("Bạn không có quyền đính kèm ảnh cho yêu cầu này");
        }
        String path = storageService.storeRequestImage(id, file);
        RequestAttachment attachment = new RequestAttachment();
        attachment.requestId = id;
        attachment.fileName = file.getOriginalFilename() == null ? "image" : file.getOriginalFilename();
        attachment.filePath = path;
        attachment.uploadedBy = resident.fullName;
        attachment.createdAt = LocalDateTime.now();
        attachmentRepository.save(attachment);
        auditService.log(user.username(), "Cư dân đính kèm ảnh phản ánh", "REQUEST", id, attachment.fileName);
        return attachmentView(attachment);
    }

    private Map<String, Object> attachmentView(RequestAttachment attachment) {
        return Common.map("id", attachment.id, "requestId", attachment.requestId,
                "fileName", attachment.fileName, "filePath", attachment.filePath,
                "uploadedBy", attachment.uploadedBy, "createdAt", attachment.createdAt);
    }

    @PostMapping("/requests/{id}/comments")
    public Map<String, Object> addComment(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                          @RequestBody CommentCreate body) {
        Resident resident = currentResident(user);
        MaintenanceRequest r = requestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("KhÃ´ng tÃ¬m tháº¥y yÃªu cáº§u"));
        if (!resident.apartmentId.equals(r.apartmentId)) {
            throw ApiException.forbidden("Báº¡n khÃ´ng cÃ³ quyá»n trao Ä‘á»•i trÃªn yÃªu cáº§u nÃ y");
        }
        if (body.content() == null || body.content().isBlank()) {
            throw ApiException.badRequest("Ná»™i dung khÃ´ng Ä‘Æ°á»£c Ä‘á»ƒ trá»‘ng");
        }
        RequestComment c = new RequestComment();
        c.requestId = id;
        c.userName = resident.fullName;
        c.content = body.content().trim();
        c.internalNote = false;
        c.createdAt = LocalDateTime.now();
        commentRepository.save(c);
        return Common.map("id", c.id, "userName", c.userName, "content", c.content, "createdAt", c.createdAt);
    }

    @PatchMapping("/requests/{id}/rating")
    public Map<String, Object> rate(@AuthenticationPrincipal AuthUser user, @PathVariable Long id,
                                    @RequestBody RatingCreate body) {
        Resident resident = currentResident(user);
        MaintenanceRequest r = requestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("KhÃ´ng tÃ¬m tháº¥y yÃªu cáº§u"));
        if (!resident.apartmentId.equals(r.apartmentId)) {
            throw ApiException.forbidden("Báº¡n khÃ´ng cÃ³ quyá»n Ä‘Ã¡nh giÃ¡ yÃªu cáº§u nÃ y");
        }
        if (!"COMPLETED".equals(r.status)) {
            throw ApiException.badRequest("Chá»‰ cÃ³ thá»ƒ Ä‘Ã¡nh giÃ¡ yÃªu cáº§u Ä‘Ã£ hoÃ n thÃ nh");
        }
        if (body.rating() == null || body.rating() < 1 || body.rating() > 5) {
            throw ApiException.badRequest("Äiá»ƒm Ä‘Ã¡nh giÃ¡ pháº£i tá»« 1 Ä‘áº¿n 5");
        }
        r.rating = body.rating();
        r.ratingComment = body.comment();
        requestRepository.save(r);
        auditService.log(user.username(), "CÆ° dÃ¢n Ä‘Ã¡nh giÃ¡ yÃªu cáº§u", "REQUEST", id, "Sá»‘ sao: " + r.rating);
        return viewService.requestView(r);
    }

    @GetMapping("/announcements")
    public List<Map<String, Object>> announcements(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        Apartment apartment = apartmentRepository.findById(resident.apartmentId).orElse(null);
        if (apartment == null) return List.of();
        return eligibleAnnouncements(apartment).stream()
                .map(a -> announcementView(a, resident.id)).toList();
    }

    @PostMapping("/announcements/{id}/read")
    @Transactional
    public Map<String, Object> markRead(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Resident resident = currentResident(user);
        Announcement announcement = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("KhÃ´ng tÃ¬m tháº¥y thÃ´ng bÃ¡o"));
        if (readRepository.findByAnnouncementIdAndResidentId(id, resident.id).isEmpty()) {
            AnnouncementRead read = new AnnouncementRead();
            read.announcementId = id;
            read.residentId = resident.id;
            read.readAt = LocalDateTime.now();
            readRepository.save(read);
            announcement.readCount = announcement.readCount + 1;
            announcementRepository.save(announcement);
        }
        return Common.map("message", "ÄÃ£ Ä‘Ã¡nh dáº¥u Ä‘Ã£ Ä‘á»c");
    }

    @GetMapping("/visitors")
    public List<Map<String, Object>> visitors(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        return visitorRepository.findByApartmentIdOrderByExpectedAtDesc(resident.apartmentId).stream()
                .map(this::visitorView).toList();
    }

    @PostMapping("/visitors")
    public Map<String, Object> registerVisitor(@AuthenticationPrincipal AuthUser user, @RequestBody VisitorCreate body) {
        Resident resident = currentResident(user);
        if (body.visitorName() == null || body.visitorName().isBlank()
                || body.expectedAt() == null || body.expectedAt().isBlank()) {
            throw ApiException.badRequest("Vui lÃ²ng nháº­p tÃªn khÃ¡ch vÃ  thá»i gian dá»± kiáº¿n");
        }
        Visitor v = new Visitor();
        v.visitorName = body.visitorName().trim();
        v.apartmentId = resident.apartmentId;
        v.registrantName = resident.fullName;
        v.expectedAt = LocalDateTime.parse(body.expectedAt());
        v.status = "REGISTERED";
        v.note = body.note();
        v.createdAt = LocalDateTime.now();
        visitorRepository.save(v);
        auditService.log(user.username(), "CÆ° dÃ¢n Ä‘Äƒng kÃ½ khÃ¡ch", "VISITOR", v.id, v.visitorName);
        return visitorView(v);
    }

    @GetMapping("/vehicles")
    public List<Map<String, Object>> vehicles(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        return vehicleRepository.findByApartmentId(resident.apartmentId).stream()
                .map(viewService::vehicleView).toList();
    }

    @PostMapping("/vehicles")
    public Map<String, Object> registerVehicle(@AuthenticationPrincipal AuthUser user, @RequestBody VehicleCreate body) {
        Resident resident = currentResident(user);
        if (body.plateNumber() == null || body.plateNumber().isBlank()) {
            throw ApiException.badRequest("Vui lÃ²ng nháº­p biá»ƒn sá»‘ xe");
        }
        boolean duplicate = vehicleRepository.findAll().stream()
                .filter(v -> "ACTIVE".equals(v.status))
                .anyMatch(v -> v.plateNumber.equalsIgnoreCase(body.plateNumber().trim()));
        if (duplicate) throw ApiException.conflict("Biá»ƒn sá»‘ Ä‘Ã£ Ä‘Æ°á»£c Ä‘Äƒng kÃ½");
        Vehicle v = new Vehicle();
        v.plateNumber = body.plateNumber().trim().toUpperCase();
        v.vehicleType = body.vehicleType() == null ? "MOTORBIKE" : body.vehicleType();
        v.apartmentId = resident.apartmentId;
        v.ownerName = resident.fullName;
        v.cardCode = "CARD-" + (1000 + new Random().nextInt(9000));
        v.slot = body.slot();
        v.registeredAt = LocalDate.now();
        v.status = "ACTIVE";
        vehicleRepository.save(v);
        auditService.log(user.username(), "CÆ° dÃ¢n Ä‘Äƒng kÃ½ phÆ°Æ¡ng tiá»‡n", "VEHICLE", v.id, v.plateNumber);
        return viewService.vehicleView(v);
    }

    @GetMapping("/profile")
    public Map<String, Object> profile(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        return Common.map("resident", viewService.residentView(resident),
                "account", userRepository.findById(user.id()).map(viewService::userView).orElse(null));
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(@AuthenticationPrincipal AuthUser user, @RequestBody ProfileUpdate body) {
        Resident resident = currentResident(user);
        if (body.fullName() == null || body.fullName().isBlank()) {
            throw ApiException.badRequest("Há» tÃªn khÃ´ng Ä‘Æ°á»£c Ä‘á»ƒ trá»‘ng");
        }
        resident.fullName = body.fullName().trim();
        resident.phone = body.phone();
        resident.email = body.email();
        residentRepository.save(resident);
        userRepository.findById(user.id()).ifPresent(u -> {
            u.fullName = resident.fullName;
            u.phone = resident.phone;
            userRepository.save(u);
        });
        auditService.log(user.username(), "CÆ° dÃ¢n cáº­p nháº­t há»“ sÆ¡", "RESIDENT", resident.id, "Cáº­p nháº­t thÃ´ng tin cÃ¡ nhÃ¢n");
        return Common.map("message", "Cáº­p nháº­t há»“ sÆ¡ thÃ nh cÃ´ng", "resident", viewService.residentView(resident));
    }

    @GetMapping("/feedback")
    public List<Feedback> feedback(@AuthenticationPrincipal AuthUser user) {
        Resident resident = currentResident(user);
        return feedbackRepository.findByResidentIdOrderByCreatedAtDesc(resident.id);
    }

    @PostMapping("/feedback")
    public Feedback createFeedback(@AuthenticationPrincipal AuthUser user, @RequestBody FeedbackCreate body) {
        Resident resident = currentResident(user);
        if (body.rating() == null || body.rating() < 1 || body.rating() > 5) {
            throw ApiException.badRequest("Äiá»ƒm Ä‘Ã¡nh giÃ¡ pháº£i tá»« 1 Ä‘áº¿n 5");
        }
        Feedback f = new Feedback();
        f.residentId = resident.id;
        f.residentName = resident.fullName;
        Apartment apartment = apartmentRepository.findById(resident.apartmentId).orElse(null);
        f.apartmentCode = apartment == null ? "" : apartment.code;
        f.service = body.service() == null ? "Dá»‹ch vá»¥ chung" : body.service();
        f.rating = body.rating();
        f.content = body.content();
        f.replyStatus = "PENDING";
        f.createdAt = LocalDateTime.now();
        feedbackRepository.save(f);
        auditService.log(user.username(), "CÆ° dÃ¢n gá»­i Ä‘Ã¡nh giÃ¡", "FEEDBACK", f.id, "ÄÃ¡nh giÃ¡ dá»‹ch vá»¥");
        return f;
    }

    private Resident currentResident(AuthUser user) {
        if (user == null || user.residentId() == null) {
            throw ApiException.forbidden("TÃ i khoáº£n chÆ°a Ä‘Æ°á»£c liÃªn káº¿t vá»›i há»“ sÆ¡ cÆ° dÃ¢n");
        }
        Resident resident = residentRepository.findById(user.residentId())
                .orElseThrow(() -> ApiException.forbidden("KhÃ´ng tÃ¬m tháº¥y há»“ sÆ¡ cÆ° dÃ¢n"));
        if (resident.apartmentId == null) {
            throw ApiException.forbidden("Há»“ sÆ¡ cÆ° dÃ¢n chÆ°a Ä‘Æ°á»£c liÃªn káº¿t vá»›i cÄƒn há»™");
        }
        return resident;
    }

    private List<Announcement> eligibleAnnouncements(Apartment apartment) {
        Building building = buildingRepository.findById(apartment.buildingId).orElse(null);
        LocalDateTime now = LocalDateTime.now();
        return announcementRepository.findByStatusOrderByPublishedAtDesc("PUBLISHED").stream()
                .filter(a -> a.endsAt == null || a.endsAt.isAfter(now))
                .filter(a -> "ALL".equals(a.targetType)
                        || ("BUILDING".equals(a.targetType) && building != null
                        && building.code.equals(a.targetValue)))
                .toList();
    }

    private Map<String, Object> announcementView(Announcement a, Long residentId) {
        boolean read = readRepository.findByAnnouncementIdAndResidentId(a.id, residentId).isPresent();
        return Common.map("id", a.id, "title", a.title, "content", a.content, "category", a.category,
                "priority", a.priority, "targetType", a.targetType, "targetValue", a.targetValue,
                "status", a.status, "publishedAt", a.publishedAt, "endsAt", a.endsAt,
                "createdBy", a.createdBy, "readCount", a.readCount, "attachmentName", a.attachmentName,
                "read", read);
    }

    private Map<String, Object> visitorView(Visitor v) {
        Apartment a = apartmentRepository.findById(v.apartmentId).orElse(null);
        return Common.map("id", v.id, "confirmationCode", "VIS-" + String.format("%05d", v.id),
                "visitorName", v.visitorName, "apartmentCode", a == null ? "" : a.code,
                "registrantName", v.registrantName, "expectedAt", v.expectedAt,
                "checkedInAt", v.checkedInAt, "checkedOutAt", v.checkedOutAt,
                "confirmedBy", v.confirmedBy, "status", v.status, "note", v.note);
    }

    private String nextRequestCode() {
        int seq = requestRepository.findAll().size() + 1;
        while (requestRepository.existsByCode("REQ-" + LocalDate.now().getYear() + "-"
                + String.format("%04d", seq))) {
            seq++;
        }
        return "REQ-" + LocalDate.now().getYear() + "-" + String.format("%04d", seq);
    }
}

