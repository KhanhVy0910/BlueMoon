package com.bluemoon.web;

import com.bluemoon.domain.AuditLog;
import com.bluemoon.domain.Resident;
import com.bluemoon.domain.Role;
import com.bluemoon.domain.UserAccount;
import com.bluemoon.repo.AuditLogRepository;
import com.bluemoon.repo.ResidentRepository;
import com.bluemoon.repo.RoleRepository;
import com.bluemoon.repo.UserAccountRepository;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final ResidentRepository residentRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final ViewService viewService;
    private final AuditService auditService;

    public AdminController(UserAccountRepository userRepository, RoleRepository roleRepository,
                           ResidentRepository residentRepository, AuditLogRepository auditLogRepository,
                           PasswordEncoder passwordEncoder, ViewService viewService,
                           AuditService auditService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.residentRepository = residentRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record UserRequest(String username, String email, String password, String fullName,
                              String phone, String role) {
    }

    public record LockRequest(boolean locked) {
    }

    public record ResetPasswordRequest(String password) {
    }

    public record ApproveRequest(Long residentId) {
    }

    public record RejectRequest(String reason) {
    }

    @GetMapping("/users")
    public List<Map<String, Object>> users(@RequestParam(required = false) String search,
                                           @RequestParam(required = false) String role,
                                           @RequestParam(required = false) String approvalStatus) {
        return userRepository.findAllByOrderByIdAsc().stream()
                .map(viewService::userView)
                .filter(u -> role == null || role.isBlank() || role.equals(u.get("role")))
                .filter(u -> approvalStatus == null || approvalStatus.isBlank()
                        || approvalStatus.equals(u.get("approvalStatus")))
                .filter(u -> search == null || search.isBlank()
                        || String.valueOf(u.get("fullName")).toLowerCase().contains(search.toLowerCase())
                        || String.valueOf(u.get("username")).toLowerCase().contains(search.toLowerCase()))
                .toList();
    }

    @PostMapping("/users")
    public Map<String, Object> createUser(@AuthenticationPrincipal AuthUser authUser,
                                          @RequestBody UserRequest request) {
        if (request.username() == null || request.username().isBlank()
                || request.email() == null || request.email().isBlank()
                || request.fullName() == null || request.fullName().isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập đầy đủ tên đăng nhập, email và họ tên");
        }
        if (userRepository.existsByUsernameIgnoreCase(request.username())) {
            throw ApiException.conflict("Tên đăng nhập đã tồn tại");
        }
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw ApiException.conflict("Email đã tồn tại");
        }
        Role role = roleRepository.findByCode(request.role())
                .orElseThrow(() -> ApiException.badRequest("Vai trò không hợp lệ"));
        UserAccount user = new UserAccount();
        user.username = request.username().trim();
        user.email = request.email().trim();
        user.fullName = request.fullName().trim();
        user.phone = request.phone();
        user.roleId = role.id;
        user.passwordHash = passwordEncoder.encode(
                request.password() == null || request.password().isBlank() ? "123456" : request.password());
        userRepository.save(user);
        auditService.log(authUser.id(), "Tạo tài khoản người dùng", "USER", user.id, "Tạo tài khoản " + user.username);
        return viewService.userView(user);
    }

    @PutMapping("/users/{id}")
    public Map<String, Object> updateUser(@AuthenticationPrincipal AuthUser authUser,
                                          @PathVariable Long id, @RequestBody UserRequest request) {
        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.fullName = request.fullName().trim();
        }
        if (request.phone() != null) {
            user.phone = request.phone();
        }
        if (request.email() != null && !request.email().isBlank()
                && !request.email().equalsIgnoreCase(user.email)) {
            if (userRepository.existsByEmailIgnoreCase(request.email())) {
                throw ApiException.conflict("Email đã tồn tại");
            }
            user.email = request.email().trim();
        }
        if (request.role() != null && !request.role().isBlank()) {
            Role role = roleRepository.findByCode(request.role())
                    .orElseThrow(() -> ApiException.badRequest("Vai trò không hợp lệ"));
            user.roleId = role.id;
        }
        if (request.password() != null && !request.password().isBlank()) {
            user.passwordHash = passwordEncoder.encode(request.password());
        }
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(authUser.id(), "Cập nhật tài khoản người dùng", "USER", user.id, "Cập nhật " + user.username);
        return viewService.userView(user);
    }

    @PatchMapping("/users/{id}/lock")
    public Map<String, Object> lockUser(@AuthenticationPrincipal AuthUser authUser,
                                        @PathVariable Long id, @RequestBody LockRequest request) {
        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (user.id.equals(authUser.id()) && request.locked()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể khóa chính tài khoản đang đăng nhập");
        }
        user.locked = request.locked();
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(authUser.id(), request.locked() ? "Khóa tài khoản" : "Mở khóa tài khoản",
                "USER", user.id, (request.locked() ? "Khóa " : "Mở khóa ") + user.username);
        return viewService.userView(user);
    }

    @PatchMapping("/users/{id}/reset-password")
    public Map<String, Object> resetPassword(@AuthenticationPrincipal AuthUser authUser,
                                             @PathVariable Long id, @RequestBody ResetPasswordRequest request) {
        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (request.password() == null || request.password().length() < 6) {
            throw ApiException.badRequest("Mật khẩu phải có ít nhất 6 ký tự");
        }
        user.passwordHash = passwordEncoder.encode(request.password());
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(authUser.id(), "Đặt lại mật khẩu người dùng", "USER", user.id,
                "Đặt lại mật khẩu cho " + user.username);
        return Common.map("message", "Đặt lại mật khẩu thành công");
    }

    @GetMapping("/users/unlinked-residents")
    public List<Map<String, Object>> unlinkedResidents() {
        return residentRepository.findByUserIdIsNullOrderByFullNameAsc().stream()
                .map(viewService::residentView)
                .toList();
    }

    @PatchMapping("/users/{id}/approve")
    @Transactional
    public Map<String, Object> approveUser(@AuthenticationPrincipal AuthUser authUser,
                                           @PathVariable Long id,
                                           @RequestBody(required = false) ApproveRequest request) {
        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (!"PENDING".equals(user.approvalStatus)) {
            throw ApiException.badRequest("Tài khoản này không ở trạng thái chờ duyệt");
        }
        if (request == null || request.residentId() == null) {
            throw ApiException.badRequest("Phải liên kết tài khoản với hồ sơ cư dân trước khi duyệt");
        }
        Resident resident = residentRepository.findById(request.residentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy hồ sơ cư dân"));
        if (resident.userId != null) {
            throw ApiException.conflict("Hồ sơ cư dân này đã được liên kết với tài khoản khác");
        }
        resident.userId = user.id;
        resident.updatedAt = LocalDateTime.now();
        residentRepository.save(resident);
        String linkNote = " và liên kết cư dân " + resident.residentCode;
        user.approvalStatus = "APPROVED";
        user.rejectionReason = null;
        user.approvedBy = authUser.id();
        user.approvedAt = LocalDateTime.now();
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(authUser.id(), "Phê duyệt tài khoản cư dân", "USER", user.id,
                "Duyệt tài khoản " + user.username + linkNote);
        return viewService.userView(user);
    }

    @PatchMapping("/users/{id}/reject")
    public Map<String, Object> rejectUser(@AuthenticationPrincipal AuthUser authUser,
                                          @PathVariable Long id,
                                          @RequestBody(required = false) RejectRequest request) {
        UserAccount user = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (!"PENDING".equals(user.approvalStatus)) {
            throw ApiException.badRequest("Tài khoản này không ở trạng thái chờ duyệt");
        }
        String reason = (request == null || request.reason() == null) ? "" : request.reason().trim();
        user.approvalStatus = "REJECTED";
        user.rejectionReason = reason.isBlank() ? null : reason;
        user.approvedBy = authUser.id();
        user.approvedAt = LocalDateTime.now();
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(authUser.id(), "Từ chối tài khoản cư dân", "USER", user.id,
                "Từ chối tài khoản " + user.username + (reason.isBlank() ? "" : " - Lý do: " + reason));
        return viewService.userView(user);
    }

    @GetMapping("/roles")
    public List<Map<String, Object>> roles() {
        return roleRepository.findAllByOrderByCodeAsc().stream()
                .map(r -> Common.map("id", r.id, "code", r.code, "name", r.name,
                        "description", r.description, "isActive", r.isActive))
                .toList();
    }

    @GetMapping("/audit-logs")
    public List<Map<String, Object>> auditLogs(@RequestParam(required = false) String action,
                                               @RequestParam(required = false) String status) {
        return auditLogRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(l -> action == null || action.isBlank() || l.action.contains(action))
                .filter(l -> status == null || status.isBlank() || status.equals(l.status))
                .map(this::auditView)
                .toList();
    }

    private Map<String, Object> auditView(AuditLog log) {
        UserAccount user = log.userId == null ? null : userRepository.findById(log.userId).orElse(null);
        return Common.map(
                "id", log.id, "userId", log.userId,
                "username", user == null ? "system" : user.username,
                "fullName", user == null ? "Hệ thống" : user.fullName,
                "action", log.action, "entityType", log.entityType, "entityId", log.entityId,
                "status", log.status, "details", log.details, "ipAddress", log.ipAddress,
                "createdAt", log.createdAt);
    }
}
