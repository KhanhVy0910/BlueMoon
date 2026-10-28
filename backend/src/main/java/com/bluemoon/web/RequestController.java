package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.StorageService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
public class RequestController {
    private final MaintenanceRequestRepository requestRepository;
    private final RequestCommentRepository commentRepository;
    private final RequestAttachmentRepository attachmentRepository;
    private final ApartmentRepository apartmentRepository;
    private final ResidentRepository residentRepository;
    private final ViewService viewService;
    private final AuditService auditService;
    private final StorageService storageService;

    public RequestController(MaintenanceRequestRepository requestRepository, RequestCommentRepository commentRepository,
                             RequestAttachmentRepository attachmentRepository,
                             ApartmentRepository apartmentRepository, ResidentRepository residentRepository,
                             ViewService viewService, AuditService auditService, StorageService storageService) {
        this.requestRepository = requestRepository;
        this.commentRepository = commentRepository;
        this.attachmentRepository = attachmentRepository;
        this.apartmentRepository = apartmentRepository;
        this.residentRepository = residentRepository;
        this.viewService = viewService;
        this.auditService = auditService;
        this.storageService = storageService;
    }

    public record RequestCreate(String title, String description, Long apartmentId, String category,
                                String priority, String location, String residentName, String assignedTo,
                                String dueDate) {
    }

    public record AssignRequest(String assignedTo, String priority, String dueDate) {
    }

    public record StatusRequest(String status, String note) {
    }

    public record CommentRequest(String content, Boolean internalNote) {
    }

    public record RatingRequest(Integer rating, String comment) {
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public List<Map<String, Object>> list(@RequestParam(required = false) Long buildingId,
                                          @RequestParam(required = false) String category,
                                          @RequestParam(required = false) String priority,
                                          @RequestParam(required = false) String status,
                                          @RequestParam(required = false) String assignedTo,
                                          @RequestParam(required = false) String search,
                                          @RequestParam(required = false) Boolean mine,
                                          @AuthenticationPrincipal AuthUser user) {
        return requestRepository.findAll().stream()
                .filter(r -> buildingId == null || apartmentRepository.findById(r.apartmentId == null ? -1 : r.apartmentId)
                        .map(a -> buildingId.equals(a.buildingId)).orElse(false))
                .filter(r -> category == null || category.isBlank() || category.equals(r.category))
                .filter(r -> priority == null || priority.isBlank() || priority.equals(r.priority))
                .filter(r -> status == null || status.isBlank() || status.equals(r.status))
                .filter(r -> assignedTo == null || assignedTo.isBlank() || assignedTo.equals(r.assignedTo))
                .filter(r -> !"TECHNICIAN".equals(user.role()) || (r.assignedTo != null && r.assignedTo.equals(user.fullName())))
                .filter(r -> !Boolean.TRUE.equals(mine) || (r.assignedTo != null && r.assignedTo.equals(user.fullName())))
                .filter(r -> search == null || search.isBlank()
                        || r.code.toLowerCase().contains(search.toLowerCase())
                        || r.title.toLowerCase().contains(search.toLowerCase())
                        || (r.apartmentId != null && apartmentRepository.findById(r.apartmentId)
                        .map(a -> a.code.toLowerCase().contains(search.toLowerCase())).orElse(false)))
                .sorted(Comparator.comparing((MaintenanceRequest r) -> r.createdAt).reversed())
                .map(viewService::requestView).toList();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> detail(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        MaintenanceRequest r = find(id);
        if ("TECHNICIAN".equals(user.role()) && (r.assignedTo == null || !r.assignedTo.equals(user.fullName()))) {
            throw ApiException.forbidden("Bạn chỉ có thể xem yêu cầu được phân công cho mình");
        }
        Map<String, Object> result = viewService.requestView(r);
        result.put("comments", commentRepository.findByRequestIdOrderByCreatedAtAsc(id));
        result.put("attachments", attachmentViews(id));
        result.put("apartmentResidents", r.apartmentId == null ? List.of() : residentRepository
                .findByApartmentId(r.apartmentId).stream().map(viewService::residentView).toList());
        return result;
    }

    @PostMapping("/{id}/attachments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> uploadAttachment(@PathVariable Long id, @RequestParam("file") MultipartFile file,
                                                @AuthenticationPrincipal AuthUser user) {
        MaintenanceRequest r = find(id);
        if ("TECHNICIAN".equals(user.role()) && (r.assignedTo == null || !r.assignedTo.equals(user.fullName()))) {
            throw ApiException.forbidden("Bạn chỉ có thể đính kèm ảnh cho yêu cầu được phân công cho mình");
        }
        String path = storageService.storeRequestImage(id, file);
        RequestAttachment attachment = new RequestAttachment();
        attachment.requestId = id;
        attachment.fileName = file.getOriginalFilename() == null ? "image" : file.getOriginalFilename();
        attachment.filePath = path;
        attachment.uploadedBy = user.fullName();
        attachment.createdAt = LocalDateTime.now();
        attachmentRepository.save(attachment);
        auditService.log(user.username(), "Đính kèm ảnh yêu cầu", "REQUEST", id, attachment.fileName);
        return attachmentView(attachment);
    }

    private List<Map<String, Object>> attachmentViews(Long requestId) {
        return attachmentRepository.findByRequestIdOrderByCreatedAtAsc(requestId).stream()
                .map(this::attachmentView).toList();
    }

    private Map<String, Object> attachmentView(RequestAttachment attachment) {
        return Common.map("id", attachment.id, "requestId", attachment.requestId,
                "fileName", attachment.fileName, "filePath", attachment.filePath,
                "uploadedBy", attachment.uploadedBy, "createdAt", attachment.createdAt);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> create(@RequestBody RequestCreate body, @AuthenticationPrincipal AuthUser user) {
        if (body.title() == null || body.title().isBlank()) {
            throw ApiException.badRequest("Tiêu đề yêu cầu không được để trống");
        }
        MaintenanceRequest r = new MaintenanceRequest();
        r.code = nextCode();
        r.title = body.title().trim();
        r.description = body.description();
        r.apartmentId = body.apartmentId();
        r.category = body.category() == null ? "Khác" : body.category();
        r.priority = body.priority() == null ? "NORMAL" : body.priority();
        r.status = "NEW";
        r.location = body.location();
        r.createdBy = user.id();
        r.residentName = body.residentName();
        if (r.apartmentId != null) {
            Apartment a = apartmentRepository.findById(r.apartmentId)
                    .orElseThrow(() -> ApiException.badRequest("Căn hộ không tồn tại"));
            if (r.residentName == null) {
                r.residentName = "Căn hộ " + a.code;
            }
        }
        r.assignedTo = body.assignedTo();
        r.createdAt = LocalDateTime.now();
        r.dueDate = Common.dateTime(body.dueDate());
        requestRepository.save(r);
        auditService.log(user.username(), "Tạo yêu cầu nội bộ", "REQUEST", r.id, r.title);
        return viewService.requestView(r);
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> assign(@PathVariable Long id, @RequestBody AssignRequest body,
                                      @AuthenticationPrincipal AuthUser user) {
        MaintenanceRequest r = find(id);
        r.assignedTo = body.assignedTo();
        if (body.priority() != null && !body.priority().isBlank()) r.priority = body.priority();
        if (body.dueDate() != null && !body.dueDate().isBlank()) r.dueDate = Common.dateTime(body.dueDate());
        if ("NEW".equals(r.status) && r.assignedTo != null) r.status = "RECEIVED";
        requestRepository.save(r);
        auditService.log(user.username(), "Phân công yêu cầu", "REQUEST", r.id,
                "Giao cho: " + r.assignedTo);
        return viewService.requestView(r);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> status(@PathVariable Long id, @RequestBody StatusRequest body,
                                      @AuthenticationPrincipal AuthUser user) {
        MaintenanceRequest r = find(id);
        if ("TECHNICIAN".equals(user.role()) && (r.assignedTo == null || !r.assignedTo.equals(user.fullName()))) {
            throw ApiException.forbidden("Bạn chỉ có thể cập nhật yêu cầu được phân công cho mình");
        }
        if (body.status() == null || body.status().isBlank()) {
            throw ApiException.badRequest("Trạng thái không hợp lệ");
        }
        r.status = body.status();
        if ("COMPLETED".equals(r.status)) {
            r.completedAt = LocalDateTime.now();
        }
        requestRepository.save(r);
        if (body.note() != null && !body.note().isBlank()) {
            addComment(r, user, body.note(), false);
        }
        auditService.log(user.username(), "Cập nhật trạng thái yêu cầu", "REQUEST", r.id,
                "Trạng thái: " + r.status);
        return viewService.requestView(r);
    }

    @PostMapping("/{id}/comments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> comment(@PathVariable Long id, @RequestBody CommentRequest body,
                                       @AuthenticationPrincipal AuthUser user) {
        MaintenanceRequest r = find(id);
        if ("TECHNICIAN".equals(user.role()) && (r.assignedTo == null || !r.assignedTo.equals(user.fullName()))) {
            throw ApiException.forbidden("Bạn chỉ có thể trao đổi trên yêu cầu được phân công cho mình");
        }
        if (body.content() == null || body.content().isBlank()) {
            throw ApiException.badRequest("Nội dung trao đổi không được để trống");
        }
        RequestComment comment = addComment(r, user, body.content().trim(), Boolean.TRUE.equals(body.internalNote()));
        auditService.log(user.username(), "Trao đổi yêu cầu", "REQUEST", r.id, "Thêm phản hồi");
        return Common.map("id", comment.id, "userName", comment.userName, "content", comment.content,
                "internalNote", comment.internalNote, "createdAt", comment.createdAt);
    }

    private RequestComment addComment(MaintenanceRequest r, AuthUser user, String content, boolean internal) {
        RequestComment c = new RequestComment();
        c.requestId = r.id;
        c.userName = user.fullName();
        c.content = content;
        c.internalNote = internal;
        c.createdAt = LocalDateTime.now();
        return commentRepository.save(c);
    }

    @PatchMapping("/{id}/rating")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    public Map<String, Object> rating(@PathVariable Long id, @RequestBody RatingRequest body,
                                      @AuthenticationPrincipal AuthUser user) {
        MaintenanceRequest r = find(id);
        if (!"COMPLETED".equals(r.status)) {
            throw ApiException.badRequest("Chỉ có thể đánh giá yêu cầu đã hoàn thành");
        }
        if (body.rating() == null || body.rating() < 1 || body.rating() > 5) {
            throw ApiException.badRequest("Điểm đánh giá phải từ 1 đến 5");
        }
        r.rating = body.rating();
        r.ratingComment = body.comment();
        requestRepository.save(r);
        auditService.log(user.username(), "Đánh giá yêu cầu", "REQUEST", r.id, "Số sao: " + r.rating);
        return viewService.requestView(r);
    }

    private MaintenanceRequest find(Long id) {
        return requestRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy yêu cầu"));
    }

    private String nextCode() {
        int seq = requestRepository.findAll().size() + 1;
        while (requestRepository.existsByCode("REQ-" + LocalDateTime.now().getYear() + "-"
                + String.format("%04d", seq))) {
            seq++;
        }
        return "REQ-" + LocalDateTime.now().getYear() + "-" + String.format("%04d", seq);
    }
}
