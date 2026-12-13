package com.bluemoon.web;

import com.bluemoon.domain.PasswordResetToken;
import com.bluemoon.domain.Resident;
import com.bluemoon.domain.Role;
import com.bluemoon.domain.UserAccount;
import com.bluemoon.repo.PasswordResetTokenRepository;
import com.bluemoon.repo.ResidentRepository;
import com.bluemoon.repo.RoleRepository;
import com.bluemoon.repo.UserAccountRepository;
import com.bluemoon.security.AuthUser;
import com.bluemoon.security.JwtService;
import com.bluemoon.service.AuditService;
import com.bluemoon.service.ViewService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final ResidentRepository residentRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final ViewService viewService;

    public AuthController(UserAccountRepository userRepository, RoleRepository roleRepository,
                          ResidentRepository residentRepository, PasswordResetTokenRepository tokenRepository,
                          PasswordEncoder passwordEncoder, JwtService jwtService,
                          AuditService auditService, ViewService viewService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.residentRepository = residentRepository;
        this.tokenRepository = tokenRepository;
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

    public record ForgotRequest(String account) {
    }

    public record ResetRequest(String token, String newPassword) {
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody LoginRequest request) {
        if (request.username() == null || request.password() == null) {
            throw ApiException.badRequest("Vui lòng nhập tên đăng nhập và mật khẩu");
        }
        UserAccount user = userRepository
                .findByUsernameIgnoreCaseOrEmailIgnoreCase(request.username().trim(), request.username().trim())
                .orElse(null);
        if (user == null || !passwordEncoder.matches(request.password(), user.passwordHash)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Tên đăng nhập hoặc mật khẩu không chính xác");
        }
        if (user.locked) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa. Vui lòng liên hệ ban quản trị.");
        }
        Role role = roleRepository.findById(user.roleId)
                .orElseThrow(() -> ApiException.badRequest("Tài khoản chưa được gán vai trò"));
        user.lastLoginAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(user.id, "Đăng nhập hệ thống", "AUTH", user.id, "Đăng nhập thành công");
        String token = jwtService.generate(user, role.code);
        return Common.map("token", token, "user", viewService.userView(user),
                "redirect", redirectForRole(role.code));
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal AuthUser authUser) {
        UserAccount user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        Resident resident = residentRepository.findByUserId(user.id).orElse(null);
        return Common.map("user", viewService.userView(user),
                "residentId", resident == null ? null : resident.id);
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(@AuthenticationPrincipal AuthUser authUser) {
        if (authUser != null) {
            auditService.log(authUser.id(), "Đăng xuất hệ thống", "AUTH", authUser.id(), "Kết thúc phiên đăng nhập");
        }
        return Common.map("message", "Đăng xuất thành công");
    }

    @PostMapping("/forgot-password")
    public Map<String, Object> forgotPassword(@RequestBody ForgotRequest body) {
        String account = body.account() == null ? "" : body.account().trim();
        UserAccount user = userRepository
                .findByUsernameIgnoreCaseOrEmailIgnoreCase(account, account).orElse(null);
        String devToken = null;
        if (user != null) {
            String raw = UUID.randomUUID().toString().replace("-", "");
            PasswordResetToken token = new PasswordResetToken();
            token.userId = user.id;
            token.tokenHash = sha256(raw);
            token.expiresAt = LocalDateTime.now().plusMinutes(30);
            tokenRepository.save(token);
            devToken = raw;
            auditService.log(user.id, "Yêu cầu khôi phục mật khẩu", "AUTH", user.id,
                    "Đã tạo mã khôi phục mật khẩu");
        }
        return Common.map("message",
                "Nếu tài khoản tồn tại, mã khôi phục đã được tạo. Liên hệ ban quản lý để nhận mã.",
                "devToken", devToken);
    }

    @PostMapping("/reset-password")
    public Map<String, Object> resetPassword(@RequestBody ResetRequest request) {
        if (request.token() == null || request.token().isBlank()
                || request.newPassword() == null || request.newPassword().length() < 6) {
            throw ApiException.badRequest("Vui lòng nhập mã khôi phục và mật khẩu mới tối thiểu 6 ký tự");
        }
        PasswordResetToken token = tokenRepository.findByTokenHash(sha256(request.token().trim()))
                .orElseThrow(() -> ApiException.badRequest("Mã khôi phục không chính xác"));
        if (token.usedAt != null) {
            throw ApiException.badRequest("Mã khôi phục đã được sử dụng");
        }
        if (token.expiresAt.isBefore(LocalDateTime.now())) {
            throw ApiException.badRequest("Mã khôi phục đã hết hạn");
        }
        UserAccount user = userRepository.findById(token.userId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        user.passwordHash = passwordEncoder.encode(request.newPassword());
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        token.usedAt = LocalDateTime.now();
        tokenRepository.save(token);
        auditService.log(user.id, "Đặt lại mật khẩu", "AUTH", user.id, "Đặt lại mật khẩu qua mã khôi phục");
        return Common.map("message", "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.");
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
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(user.id, "Đổi mật khẩu", "USER", user.id, "Người dùng đổi mật khẩu thành công");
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
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        auditService.log(user.id, "Cập nhật hồ sơ cá nhân", "USER", user.id, "Cập nhật thông tin liên hệ");
        return Common.map("message", "Cập nhật hồ sơ thành công", "user", viewService.userView(user));
    }

    private String redirectForRole(String role) {
        return switch (role) {
            case "ADMIN" -> "/admin/dashboard";
            case "ACCOUNTANT" -> "/admin/finance";
            default -> "/resident/home";
        };
    }

    private String sha256(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
