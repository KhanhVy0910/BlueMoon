package com.bluemoon.web;

import com.bluemoon.domain.UserAccount;
import com.bluemoon.repo.UserAccountRepository;
import com.bluemoon.security.AuthUser;
import com.bluemoon.security.JwtService;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final ViewService viewService;

    public AuthController(UserAccountRepository userRepository, PasswordEncoder passwordEncoder,
                          JwtService jwtService, AuditService auditService, ViewService viewService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
        this.viewService = viewService;
    }

    public record LoginRequest(String username, String password) {
    }

    public record ChangePasswordRequest(String oldPassword, String newPassword) {
    }

    public record ProfileRequest(String fullName, String phone, String email) {
    }

    public record OnboardingRequest(Boolean completed) {
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginRequest request) {
        if (request.username() == null || request.password() == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Vui lòng nhập tên đăng nhập và mật khẩu");
        }
        UserAccount user = userRepository
                .findByUsernameIgnoreCaseOrEmailIgnoreCase(request.username().trim(), request.username().trim())
                .orElse(null);
        if (user == null || !passwordEncoder.matches(request.password(), user.passwordHash)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Tên đăng nhập hoặc mật khẩu không chính xác");
        }
        if (!"ACTIVE".equals(user.status)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa. Vui lòng liên hệ ban quản trị.");
        }
        user.lastLoginAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(user.username, "Đăng nhập hệ thống", "AUTH", user.id, "Đăng nhập thành công");
        String token = jwtService.generate(user);
        return Common.map(
                "token", token,
                "user", viewService.userView(user),
                "redirect", redirectForRole(user.role));
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal AuthUser authUser) {
        UserAccount user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        Map<String, Object> result = Common.map("user", viewService.userView(user));
        if (user.residentId != null) {
            residentSummary(user.residentId, result);
        }
        return result;
    }

    private void residentSummary(Long residentId, Map<String, Object> result) {
        result.put("residentId", residentId);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(@AuthenticationPrincipal AuthUser authUser) {
        if (authUser != null) {
            auditService.log(authUser.username(), "Đăng xuất hệ thống", "AUTH", authUser.id(), "Kết thúc phiên đăng nhập");
        }
        return Common.map("message", "Đăng xuất thành công");
    }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(@RequestBody Map<String, String> body) {
        String account = body.getOrDefault("account", "").trim();
        userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(account, account).ifPresent(user ->
                auditService.log(user.username, "Yêu cầu khôi phục mật khẩu", "AUTH", user.id,
                        "Đã gửi yêu cầu khôi phục mật khẩu"));
        return Common.map("message",
                "Nếu tài khoản tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi tới email đăng ký.");
    }

    public record ResetPasswordRequest(String account, String code, String newPassword) {
    }

    @PostMapping("/reset-password")
    public Map<String, Object> resetPassword(@RequestBody ResetPasswordRequest request) {
        if (request.account() == null || request.account().isBlank()
                || request.newPassword() == null || request.newPassword().length() < 6) {
            throw ApiException.badRequest("Vui l?ng nh?p t?i kho?n v? m?t kh?u m?i c? ?t nh?t 6 k? t?");
        }
        if (!"123456".equals(request.code())) {
            throw ApiException.badRequest("M? x?c minh kh?ng ch?nh x?c");
        }
        UserAccount user = userRepository
                .findByUsernameIgnoreCaseOrEmailIgnoreCase(request.account().trim(), request.account().trim())
                .orElse(null);
        if (user != null) {
            user.passwordHash = passwordEncoder.encode(request.newPassword());
            userRepository.save(user);
            auditService.log(user.username, "??t l?i m?t kh?u", "AUTH", user.id,
                    "??t l?i m?t kh?u qua m? x?c minh demo");
        }
        return Common.map("message", "??t l?i m?t kh?u th?nh c?ng. Vui l?ng ??ng nh?p l?i.");
    }

    @PostMapping("/change-password")
    public Map<String, Object> changePassword(@AuthenticationPrincipal AuthUser authUser,
                                              @RequestBody ChangePasswordRequest request) {
        UserAccount user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (!passwordEncoder.matches(request.oldPassword(), user.passwordHash)) {
            throw ApiException.badRequest("Mật khẩu hiện tại không chính xác");
        }
        if (request.newPassword() == null || request.newPassword().length() < 6) {
            throw ApiException.badRequest("Mật khẩu mới phải có ít nhất 6 ký tự");
        }
        user.passwordHash = passwordEncoder.encode(request.newPassword());
        userRepository.save(user);
        auditService.log(user.username, "Đổi mật khẩu", "AUTH", user.id, "Người dùng đổi mật khẩu thành công");
        return Common.map("message", "Đổi mật khẩu thành công");
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(@AuthenticationPrincipal AuthUser authUser,
                                             @RequestBody ProfileRequest request) {
        UserAccount user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        if (request.fullName() == null || request.fullName().isBlank()) {
            throw ApiException.badRequest("Họ tên không được để trống");
        }
        if (request.email() != null && !request.email().equalsIgnoreCase(user.email)) {
            if (userRepository.existsByEmailIgnoreCase(request.email())) {
                throw ApiException.conflict("Email đã được sử dụng bởi tài khoản khác");
            }
            user.email = request.email();
        }
        user.fullName = request.fullName();
        user.phone = request.phone();
        userRepository.save(user);
        auditService.log(user.username, "Cập nhật hồ sơ cá nhân", "USER", user.id, "Cập nhật thông tin liên hệ");
        return Common.map("message", "Cập nhật hồ sơ thành công", "user", viewService.userView(user));
    }

    @PatchMapping("/onboarding")
    public Map<String, Object> updateOnboarding(@AuthenticationPrincipal AuthUser authUser,
                                                @RequestBody(required = false) OnboardingRequest request) {
        UserAccount user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        boolean completed = request == null || request.completed() == null || request.completed();
        user.hasCompletedOnboarding = completed;
        userRepository.save(user);
        auditService.log(user.username, completed ? "Hoàn thành hướng dẫn sử dụng" : "Mở lại hướng dẫn sử dụng",
                "USER", user.id, completed ? "Đã xem hướng dẫn onboarding" : "Đặt lại trạng thái hướng dẫn");
        return Common.map("message", "Đã cập nhật trạng thái hướng dẫn",
                "user", viewService.userView(user));
    }

    private String redirectForRole(String role) {
        return switch (role) {
            case "ADMIN", "MANAGER" -> "/admin/dashboard";
            case "ACCOUNTANT" -> "/admin/finance";
            case "TECHNICIAN" -> "/admin/requests";
            case "SECURITY" -> "/admin/visitors";
            default -> "/resident/home";
        };
    }
}
