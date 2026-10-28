package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CommunicationController {
    private final AnnouncementRepository announcementRepository;
    private final AnnouncementReadRepository readRepository;
    private final FeedbackRepository feedbackRepository;
    private final ApartmentRepository apartmentRepository;
    private final BuildingRepository buildingRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public CommunicationController(AnnouncementRepository announcementRepository,
                                   AnnouncementReadRepository readRepository,
                                   FeedbackRepository feedbackRepository,
                                   ApartmentRepository apartmentRepository,
                                   BuildingRepository buildingRepository,
                                   ViewService viewService, AuditService auditService) {
        this.announcementRepository = announcementRepository;
        this.readRepository = readRepository;
        this.feedbackRepository = feedbackRepository;
        this.apartmentRepository = apartmentRepository;
        this.buildingRepository = buildingRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record AnnouncementRequest(String title, String content, String category, String priority,
                                      String targetType, String targetValue, String status,
                                      String publishedAt, String endsAt, String attachmentName) {
    }

    public record ReplyRequest(String reply) {
    }

    @GetMapping("/announcements")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public List<Announcement> announcements(@RequestParam(required = false) String status,
                                            @RequestParam(required = false) String category,
                                            @RequestParam(required = false) String priority,
                                            @RequestParam(required = false) String search) {
        return announcementRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> status == null || status.isBlank() || status.equals(a.status))
                .filter(a -> category == null || category.isBlank() || category.equals(a.category))
                .filter(a -> priority == null || priority.isBlank() || priority.equals(a.priority))
                .filter(a -> search == null || search.isBlank() || a.title.toLowerCase().contains(search.toLowerCase()))
                .toList();
    }

    @GetMapping("/announcements/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public Map<String, Object> announcement(@PathVariable Long id) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        return Common.map("announcement", a,
                "readCount", readRepository.countByAnnouncementId(id));
    }

    @PostMapping("/announcements")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Announcement create(@RequestBody AnnouncementRequest body, @AuthenticationPrincipal AuthUser user) {
        validate(body);
        Announcement a = new Announcement();
        apply(a, body, user);
        announcementRepository.save(a);
        auditService.log(user.username(), "Tạo thông báo", "ANNOUNCEMENT", a.id, a.title);
        return a;
    }

    @PutMapping("/announcements/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Announcement update(@PathVariable Long id, @RequestBody AnnouncementRequest body,
                               @AuthenticationPrincipal AuthUser user) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        validate(body);
        apply(a, body, user);
        announcementRepository.save(a);
        auditService.log(user.username(), "Cập nhật thông báo", "ANNOUNCEMENT", a.id, a.title);
        return a;
    }

    @PatchMapping("/announcements/{id}/publish")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Announcement publish(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        a.status = "PUBLISHED";
        if (a.publishedAt == null) a.publishedAt = LocalDateTime.now();
        a.totalRecipients = targetSize(a);
        announcementRepository.save(a);
        auditService.log(user.username(), "Đăng thông báo", "ANNOUNCEMENT", a.id, a.title);
        return a;
    }

    @PatchMapping("/announcements/{id}/end")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Announcement end(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        a.status = "ENDED";
        a.endsAt = LocalDateTime.now();
        announcementRepository.save(a);
        auditService.log(user.username(), "Kết thúc thông báo", "ANNOUNCEMENT", a.id, a.title);
        return a;
    }

    private void validate(AnnouncementRequest body) {
        if (body.title() == null || body.title().isBlank() || body.content() == null || body.content().isBlank()) {
            throw ApiException.badRequest("Tiêu đề và nội dung thông báo không được để trống");
        }
        if ("BUILDING".equals(body.targetType()) && (body.targetValue() == null || body.targetValue().isBlank())) {
            throw ApiException.badRequest("Vui lòng chọn tòa nhà nhận thông báo");
        }
    }

    private void apply(Announcement a, AnnouncementRequest body, AuthUser user) {
        a.title = body.title().trim();
        a.content = body.content();
        a.category = body.category() == null ? "GENERAL" : body.category();
        a.priority = body.priority() == null ? "NORMAL" : body.priority();
        a.targetType = body.targetType() == null ? "ALL" : body.targetType();
        a.targetValue = body.targetValue();
        a.status = body.status() == null ? "DRAFT" : body.status();
        a.publishedAt = Common.dateTime(body.publishedAt());
        a.endsAt = Common.dateTime(body.endsAt());
        a.attachmentName = body.attachmentName();
        a.createdBy = user.fullName();
        a.totalRecipients = targetSize(a);
        if ("PUBLISHED".equals(a.status) && a.publishedAt == null) a.publishedAt = LocalDateTime.now();
    }

    private int targetSize(Announcement a) {
        if ("BUILDING".equals(a.targetType) && a.targetValue != null) {
            return buildingRepository.findByCode(a.targetValue)
                    .map(b -> apartmentRepository.findByBuildingId(b.id).size())
                    .orElse(0);
        }
        return (int) apartmentRepository.count();
    }

    @GetMapping("/feedback")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','ACCOUNTANT','TECHNICIAN','SECURITY')")
    public List<Feedback> feedback(@RequestParam(required = false) String service,
                                   @RequestParam(required = false) Integer rating,
                                   @RequestParam(required = false) String replyStatus,
                                   @RequestParam(required = false) String search) {
        return feedbackRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(f -> service == null || service.isBlank() || service.equals(f.service))
                .filter(f -> rating == null || rating.equals(f.rating))
                .filter(f -> replyStatus == null || replyStatus.isBlank() || replyStatus.equals(f.replyStatus))
                .filter(f -> search == null || search.isBlank()
                        || f.residentName.toLowerCase().contains(search.toLowerCase())
                        || (f.apartmentCode != null && f.apartmentCode.toLowerCase().contains(search.toLowerCase()))
                        || (f.content != null && f.content.toLowerCase().contains(search.toLowerCase())))
                .toList();
    }

    @PostMapping("/feedback")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Feedback createFeedback(@RequestBody Map<String, Object> body, @AuthenticationPrincipal AuthUser user) {
        Feedback f = new Feedback();
        f.residentName = String.valueOf(body.getOrDefault("residentName", "Cư dân"));
        f.apartmentCode = body.get("apartmentCode") == null ? null : String.valueOf(body.get("apartmentCode"));
        f.service = String.valueOf(body.getOrDefault("service", "Dịch vụ chung"));
        f.rating = body.get("rating") == null ? 5 : Integer.parseInt(String.valueOf(body.get("rating")));
        f.content = body.get("content") == null ? null : String.valueOf(body.get("content"));
        f.replyStatus = "PENDING";
        f.createdAt = LocalDateTime.now();
        feedbackRepository.save(f);
        auditService.log(user.username(), "Ghi nhận đánh giá", "FEEDBACK", f.id, "Đánh giá dịch vụ " + f.service);
        return f;
    }

    @PatchMapping("/feedback/{id}/reply")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Feedback reply(@PathVariable Long id, @RequestBody ReplyRequest body,
                          @AuthenticationPrincipal AuthUser user) {
        Feedback f = feedbackRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy đánh giá"));
        if (body.reply() == null || body.reply().isBlank()) {
            throw ApiException.badRequest("Nội dung phản hồi không được để trống");
        }
        f.reply = body.reply();
        f.replyStatus = "REPLIED";
        feedbackRepository.save(f);
        auditService.log(user.username(), "Phản hồi đánh giá", "FEEDBACK", f.id, "Phản hồi cư dân");
        return f;
    }
}
