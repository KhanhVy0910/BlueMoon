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
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasAnyRole('ADMIN','ACCOUNTANT')")
public class CommunicationController {
    private final AnnouncementRepository announcementRepository;
    private final AnnouncementRecipientRepository recipientRepository;
    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final ResidentRepository residentRepository;
    private final HouseholdRepository householdRepository;
    private final ApartmentRepository apartmentRepository;
    private final FloorRepository floorRepository;
    private final BuildingRepository buildingRepository;
    private final ViewService viewService;
    private final AuditService auditService;

    public CommunicationController(AnnouncementRepository announcementRepository,
                                   AnnouncementRecipientRepository recipientRepository,
                                   UserAccountRepository userRepository,
                                   RoleRepository roleRepository,
                                   ResidentRepository residentRepository,
                                   HouseholdRepository householdRepository,
                                   ApartmentRepository apartmentRepository,
                                   FloorRepository floorRepository,
                                   BuildingRepository buildingRepository,
                                   ViewService viewService, AuditService auditService) {
        this.announcementRepository = announcementRepository;
        this.recipientRepository = recipientRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.residentRepository = residentRepository;
        this.householdRepository = householdRepository;
        this.apartmentRepository = apartmentRepository;
        this.floorRepository = floorRepository;
        this.buildingRepository = buildingRepository;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record AnnouncementRequest(String title, String content, Boolean isImportant,
                                      String audience, String targetValue) {
    }

    @GetMapping("/announcements")
    public List<Map<String, Object>> announcements(@RequestParam(required = false) String status) {
        return announcementRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(a -> status == null || status.isBlank() || status.equals(a.status))
                .map(a -> viewService.announcementView(a, true)).toList();
    }

    @GetMapping("/announcements/{id}")
    public Map<String, Object> announcement(@PathVariable Long id) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        return viewService.announcementView(a, true);
    }

    @PostMapping("/announcements")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> create(@AuthenticationPrincipal AuthUser user, @RequestBody AnnouncementRequest req) {
        validate(req);
        Announcement a = new Announcement();
        apply(a, req);
        a.status = "DRAFT";
        a.createdBy = user.id();
        announcementRepository.save(a);
        auditService.log(user.id(), "Tạo thông báo", "ANNOUNCEMENT", a.id, a.title);
        return viewService.announcementView(a, true);
    }

    @PutMapping("/announcements/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> update(@AuthenticationPrincipal AuthUser user,
                                      @PathVariable Long id, @RequestBody AnnouncementRequest req) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        if ("PUBLISHED".equals(a.status)) {
            throw ApiException.badRequest("Không thể sửa thông báo đã phát hành");
        }
        validate(req);
        apply(a, req);
        a.updatedAt = LocalDateTime.now();
        announcementRepository.save(a);
        auditService.log(user.id(), "Cập nhật thông báo", "ANNOUNCEMENT", a.id, a.title);
        return viewService.announcementView(a, true);
    }

    @PatchMapping("/announcements/{id}/publish")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> publish(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        if ("PUBLISHED".equals(a.status)) {
            throw ApiException.badRequest("Thông báo đã được phát hành");
        }
        a.status = "PUBLISHED";
        a.publishedAt = LocalDateTime.now();
        a.updatedAt = LocalDateTime.now();
        announcementRepository.save(a);
        recipientRepository.deleteByIdAnnouncementId(a.id);
        for (UserAccount u : usersForAudience(a.audience, a.targetValue)) {
            AnnouncementRecipient recipient = new AnnouncementRecipient();
            recipient.id = new AnnouncementRecipient.AnnouncementRecipientId(a.id, u.id);
            recipientRepository.save(recipient);
        }
        auditService.log(user.id(), "Phát hành thông báo", "ANNOUNCEMENT", a.id, a.title);
        return viewService.announcementView(a, true);
    }

    @DeleteMapping("/announcements/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> delete(@AuthenticationPrincipal AuthUser user, @PathVariable Long id) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy thông báo"));
        recipientRepository.deleteByIdAnnouncementId(id);
        announcementRepository.delete(a);
        auditService.log(user.id(), "Xóa thông báo", "ANNOUNCEMENT", id, a.title);
        return Common.map("message", "Đã xóa thông báo");
    }

    private void validate(AnnouncementRequest req) {
        if (req.title() == null || req.title().isBlank() || req.content() == null || req.content().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập tiêu đề và nội dung thông báo");
        }
        if (req.audience() != null && !List.of("ALL", "BUILDING", "RESIDENTS", "CUSTOM").contains(req.audience())) {
            throw ApiException.badRequest("Đối tượng nhận không hợp lệ");
        }
    }

    private void apply(Announcement a, AnnouncementRequest req) {
        a.title = req.title().trim();
        a.content = req.content();
        a.isImportant = Boolean.TRUE.equals(req.isImportant());
        a.audience = req.audience() == null ? "ALL" : req.audience();
        a.targetValue = req.targetValue();
    }

    private Set<UserAccount> usersForAudience(String audience, String targetValue) {
        Set<UserAccount> users = new LinkedHashSet<>();
        Long residentRoleId = roleRepository.findByCode("RESIDENT").map(r -> r.id).orElse(-1L);
        switch (audience == null ? "ALL" : audience) {
            case "RESIDENTS" -> users.addAll(userRepository.findByRoleId(residentRoleId));
            case "BUILDING" -> {
                for (UserAccount u : userRepository.findAllByOrderByIdAsc()) {
                    if (belongsToBuilding(u, targetValue)) {
                        users.add(u);
                    }
                }
            }
            case "CUSTOM" -> {
                if (targetValue != null) {
                    for (String part : targetValue.split(",")) {
                        try {
                            userRepository.findById(Long.parseLong(part.trim())).ifPresent(users::add);
                        } catch (NumberFormatException ignored) {
                        }
                    }
                }
            }
            default -> users.addAll(userRepository.findAllByOrderByIdAsc());
        }
        return users;
    }

    private boolean belongsToBuilding(UserAccount user, String buildingCode) {
        if (buildingCode == null || buildingCode.isBlank()) return false;
        Resident resident = residentRepository.findByUserId(user.id).orElse(null);
        if (resident == null) return false;
        List<Household> households = new ArrayList<>();
        if (resident.householdId != null) {
            householdRepository.findById(resident.householdId).ifPresent(households::add);
        }
        for (Household h : households) {
            Apartment apartment = apartmentRepository.findById(h.apartmentId).orElse(null);
            if (apartment == null) continue;
            Floor floor = floorRepository.findById(apartment.floorId).orElse(null);
            if (floor == null) continue;
            Building building = buildingRepository.findById(floor.buildingId).orElse(null);
            if (building != null && buildingCode.equalsIgnoreCase(building.code)) {
                return true;
            }
        }
        return false;
    }
}
