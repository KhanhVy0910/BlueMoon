package com.bluemoon.web;

import com.bluemoon.domain.*;
import com.bluemoon.repo.*;
import com.bluemoon.security.AuthUser;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
public class AdminController {
    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final RolePermissionRepository permissionRepository;
    private final AuditLogRepository auditLogRepository;
    private final SettingRepository settingRepository;
    private final PasswordEncoder passwordEncoder;
    private final ViewService viewService;
    private final AuditService auditService;

    public AdminController(UserAccountRepository userRepository, RoleRepository roleRepository,
                           RolePermissionRepository permissionRepository, AuditLogRepository auditLogRepository,
                           SettingRepository settingRepository, PasswordEncoder passwordEncoder,
                           ViewService viewService, AuditService auditService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.permissionRepository = permissionRepository;
        this.auditLogRepository = auditLogRepository;
        this.settingRepository = settingRepository;
        this.passwordEncoder = passwordEncoder;
        this.viewService = viewService;
        this.auditService = auditService;
    }

    public record UserRequest(String username, String email, String password, String fullName, String phone,
                              String role, String department, String status, Long residentId) {
    }

    public record PermissionItem(String module, boolean view, boolean create, boolean edit,
                                 boolean delete, boolean approve) {
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Map<String, Object>> users(@RequestParam(required = false) String search,
                                           @RequestParam(required = false) String role,
                                           @RequestParam(required = false) String status) {
        return userRepository.findAllByOrderByIdAsc().stream()
                .filter(u -> role == null || role.isBlank() || role.equals(u.role))
                .filter(u -> status == null || status.isBlank() || status.equals(u.status))
                .filter(u -> search == null || search.isBlank()
                        || u.fullName.toLowerCase().contains(search.toLowerCase())
                        || u.username.toLowerCase().contains(search.toLowerCase())
                        || u.email.toLowerCase().contains(search.toLowerCase()))
                .map(viewService::userView).toList();
    }

    @PostMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> createUser(@RequestBody UserRequest body, @AuthenticationPrincipal AuthUser authUser) {
        validateUser(body, null, true);
        UserAccount u = new UserAccount();
        applyUser(u, body, true);
        userRepository.save(u);
        auditService.log(authUser.username(), "Tạo tài khoản", "USER", u.id, "Tạo tài khoản " + u.username);
        return viewService.userView(u);
    }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateUser(@PathVariable Long id, @RequestBody UserRequest body,
                                          @AuthenticationPrincipal AuthUser authUser) {
        UserAccount u = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        validateUser(body, id, false);
        applyUser(u, body, false);
        userRepository.save(u);
        auditService.log(authUser.username(), "Cập nhật tài khoản", "USER", u.id, "Cập nhật " + u.username);
        return viewService.userView(u);
    }

    @PatchMapping("/users/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> userStatus(@PathVariable Long id, @RequestBody Map<String, String> body,
                                          @AuthenticationPrincipal AuthUser authUser) {
        UserAccount u = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (id.equals(authUser.id()) && !"ACTIVE".equals(body.get("status"))) {
            throw ApiException.badRequest("Bạn không thể khóa tài khoản đang đăng nhập");
        }
        u.status = body.getOrDefault("status", "ACTIVE");
        userRepository.save(u);
        auditService.log(authUser.username(), "Khóa/mở khóa tài khoản", "USER", u.id, "Trạng thái: " + u.status);
        return viewService.userView(u);
    }

    @PatchMapping("/users/{id}/reset-password")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> resetPassword(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body,
                                             @AuthenticationPrincipal AuthUser authUser) {
        UserAccount u = userRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        String newPassword = body == null || body.get("password") == null || body.get("password").isBlank()
                ? "123456" : body.get("password");
        if (newPassword.length() < 6) throw ApiException.badRequest("Mật khẩu phải có ít nhất 6 ký tự");
        u.passwordHash = passwordEncoder.encode(newPassword);
        userRepository.save(u);
        auditService.log(authUser.username(), "Đặt lại mật khẩu", "USER", u.id, "Đặt lại mật khẩu tài khoản");
        return Common.map("message", "Đặt lại mật khẩu thành công", "defaultPassword", newPassword);
    }

    private void validateUser(UserRequest body, Long excludeId, boolean creating) {
        if (body.fullName() == null || body.fullName().isBlank()
                || body.username() == null || body.username().isBlank()
                || body.email() == null || body.email().isBlank()) {
            throw ApiException.badRequest("Họ tên, tên đăng nhập và email là bắt buộc");
        }
        if (creating && (body.password() == null || body.password().length() < 6)) {
            throw ApiException.badRequest("Mật khẩu phải có ít nhất 6 ký tự");
        }
        userRepository.findAll().stream()
                .filter(u -> !u.id.equals(excludeId))
                .filter(u -> u.username.equalsIgnoreCase(body.username().trim()))
                .findFirst().ifPresent(u -> {
                    throw ApiException.conflict("Tên đăng nhập đã tồn tại");
                });
        userRepository.findAll().stream()
                .filter(u -> !u.id.equals(excludeId))
                .filter(u -> u.email.equalsIgnoreCase(body.email().trim()))
                .findFirst().ifPresent(u -> {
                    throw ApiException.conflict("Email đã được sử dụng");
                });
        Set<String> roles = Set.of("ADMIN", "MANAGER", "ACCOUNTANT", "TECHNICIAN", "SECURITY", "RESIDENT");
        if (body.role() != null && !roles.contains(body.role())) {
            throw ApiException.badRequest("Vai trò không hợp lệ");
        }
    }

    private void applyUser(UserAccount u, UserRequest body, boolean creating) {
        u.username = body.username().trim();
        u.email = body.email().trim();
        u.fullName = body.fullName().trim();
        u.phone = body.phone();
        u.role = body.role() == null ? "RESIDENT" : body.role();
        u.department = body.department();
        u.status = body.status() == null ? "ACTIVE" : body.status();
        u.residentId = body.residentId();
        if (creating) {
            u.passwordHash = passwordEncoder.encode(body.password());
            u.createdAt = java.time.LocalDateTime.now();
        } else if (body.password() != null && body.password().length() >= 6) {
            u.passwordHash = passwordEncoder.encode(body.password());
        }
    }

    @GetMapping("/roles")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> roles() {
        List<Role> roles = roleRepository.findAll().stream().sorted(Comparator.comparing(r -> r.id)).toList();
        String[] modules = {"dashboard", "property", "residents", "finance", "requests", "announcements",
                "feedback", "vehicles", "visitors", "facilities", "maintenance", "reports", "users", "roles",
                "audit", "settings"};
        Map<String, List<Map<String, Object>>> matrix = new LinkedHashMap<>();
        for (Role role : roles) {
            List<Map<String, Object>> items = new ArrayList<>();
            for (String module : modules) {
                RolePermission p = permissionRepository.findByRoleCodeAndModule(role.code, module).orElse(null);
                items.add(Common.map("module", module, "view", p != null && p.canView,
                        "create", p != null && p.canCreate, "edit", p != null && p.canEdit,
                        "delete", p != null && p.canDelete, "approve", p != null && p.canApprove));
            }
            matrix.put(role.code, items);
        }
        return Common.map("roles", roles, "modules", modules, "permissions", matrix);
    }

    @PutMapping("/roles/{code}/permissions")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> updateRolePermissions(@PathVariable String code,
                                                     @RequestBody List<PermissionItem> items,
                                                     @AuthenticationPrincipal AuthUser user) {
        if ("ADMIN".equals(code)) {
            throw ApiException.badRequest("Không thể thay đổi quyền của vai trò Quản trị viên");
        }
        roleRepository.findByCode(code).orElseThrow(() -> ApiException.notFound("Không tìm thấy vai trò"));
        for (PermissionItem item : items) {
            RolePermission p = permissionRepository.findByRoleCodeAndModule(code, item.module())
                    .orElseGet(() -> {
                        RolePermission np = new RolePermission();
                        np.roleCode = code;
                        np.module = item.module();
                        return np;
                    });
            p.canView = item.view();
            p.canCreate = item.create();
            p.canEdit = item.edit();
            p.canDelete = item.delete();
            p.canApprove = item.approve();
            permissionRepository.save(p);
        }
        auditService.log(user.username(), "Cập nhật phân quyền", "ROLE", code, "Cập nhật ma trận quyền");
        return Common.map("message", "Cập nhật phân quyền thành công");
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasRole('ADMIN')")
    public List<AuditLog> auditLogs(@RequestParam(required = false) String username,
                                    @RequestParam(required = false) String entityType,
                                    @RequestParam(required = false) String search,
                                    @RequestParam(required = false) String from,
                                    @RequestParam(required = false) String to) {
        LocalDate fromDate = Common.date(from);
        LocalDate toDate = Common.date(to);
        return auditLogRepository.findTop300ByOrderByCreatedAtDesc().stream()
                .filter(a -> username == null || username.isBlank() || username.equals(a.username))
                .filter(a -> entityType == null || entityType.isBlank() || entityType.equals(a.entityType))
                .filter(a -> search == null || search.isBlank()
                        || a.action.toLowerCase().contains(search.toLowerCase())
                        || (a.details != null && a.details.toLowerCase().contains(search.toLowerCase())))
                .filter(a -> fromDate == null || !a.createdAt.toLocalDate().isBefore(fromDate))
                .filter(a -> toDate == null || !a.createdAt.toLocalDate().isAfter(toDate))
                .toList();
    }

    @GetMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Setting> settings() {
        return settingRepository.findAll().stream().sorted(Comparator.comparing(s -> s.settingKey)).toList();
    }

    @PutMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Setting> updateSettings(@RequestBody Map<String, String> body, @AuthenticationPrincipal AuthUser user) {
        for (Map.Entry<String, String> entry : body.entrySet()) {
            Setting s = settingRepository.findBySettingKey(entry.getKey()).orElseGet(() -> {
                Setting ns = new Setting();
                ns.settingKey = entry.getKey();
                return ns;
            });
            s.settingValue = entry.getValue();
            settingRepository.save(s);
        }
        auditService.log(user.username(), "Cập nhật cài đặt", "SETTING", null, "Cập nhật cấu hình hệ thống");
        return settingRepository.findAll().stream().sorted(Comparator.comparing(s -> s.settingKey)).toList();
    }
}
