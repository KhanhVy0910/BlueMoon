package com.bluemoon.web;

import com.bluemoon.domain.Apartment;
import com.bluemoon.domain.Building;
import com.bluemoon.domain.Floor;
import com.bluemoon.domain.PasswordResetToken;
import com.bluemoon.domain.Resident;
import com.bluemoon.domain.Role;
import com.bluemoon.domain.UserAccount;
import com.bluemoon.repo.ApartmentRepository;
import com.bluemoon.repo.BuildingRepository;
import com.bluemoon.repo.FloorRepository;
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
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserAccountRepository userRepository;
    private final RoleRepository roleRepository;
    private final ResidentRepository residentRepository;
    private final BuildingRepository buildingRepository;
    private final FloorRepository floorRepository;
    private final ApartmentRepository apartmentRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;
    private final ViewService viewService;

    public AuthController(UserAccountRepository userRepository, RoleRepository roleRepository,
                          ResidentRepository residentRepository, BuildingRepository buildingRepository,
                          FloorRepository floorRepository, ApartmentRepository apartmentRepository,
                          PasswordResetTokenRepository tokenRepository,
                          PasswordEncoder passwordEncoder, JwtService jwtService,
                          AuditService auditService, ViewService viewService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.residentRepository = residentRepository;
        this.buildingRepository = buildingRepository;
        this.floorRepository = floorRepository;
        this.apartmentRepository = apartmentRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
        this.viewService = viewService;
    }

    public record LoginRequest(String username, String password) {
    }

    public record RegisterRequest(String username, String email, String password,
                                  String fullName, String phone,
                                  String apartmentCode, String idNumber) {
    }

    public record ChangePasswordRequest(String oldPassword, String newPassword) {
    }

    public record ProfileRequest(String fullName, String phone, String email) {
    }

    public record OnboardingRequest(Boolean completed) {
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
        if ("PENDING".equals(user.approvalStatus)) {
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Tài khoản của bạn đang chờ quản trị viên phê duyệt.");
        }
        if ("REJECTED".equals(user.approvalStatus)) {
            String reason = (user.rejectionReason != null && !user.rejectionReason.isBlank())
                    ? " Lý do: " + user.rejectionReason
                    : "";
            throw new ApiException(HttpStatus.FORBIDDEN,
                    "Yêu cầu đăng ký tài khoản đã bị từ chối." + reason);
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

    @PostMapping("/register")
    public Map<String, Object> register(@RequestBody RegisterRequest request) {
        String username = request.username() == null ? "" : request.username().trim();
        String email = request.email() == null ? "" : request.email().trim();
        String fullName = request.fullName() == null ? "" : request.fullName().trim();
        String password = request.password() == null ? "" : request.password();
        String phone = request.phone() == null ? null : request.phone().trim();
        String apartmentCode = request.apartmentCode() == null ? null : request.apartmentCode().trim();
        String idNumber = request.idNumber() == null ? null : request.idNumber().trim();

        if (username.isBlank() || email.isBlank() || fullName.isBlank()) {
            throw ApiException.badRequest("Vui lòng nhập đầy đủ họ tên, tên đăng nhập và email");
        }
        if (username.contains(" ")) {
            throw ApiException.badRequest("Tên đăng nhập không được chứa khoảng trắng");
        }
        if (!email.contains("@") || !email.contains(".")) {
            throw ApiException.badRequest("Email không hợp lệ");
        }
        if (password.length() < 6) {
            throw ApiException.badRequest("Mật khẩu phải có ít nhất 6 ký tự");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw ApiException.conflict("Tên đăng nhập đã tồn tại");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("Email đã được sử dụng");
        }

        Role residentRole = roleRepository.findByCode("RESIDENT")
                .orElseThrow(() -> ApiException.badRequest("Không tìm thấy vai trò cư dân trong hệ thống"));

        UserAccount user = new UserAccount();
        user.username = username;
        user.email = email;
        user.fullName = fullName;
        user.phone = (phone == null || phone.isBlank()) ? null : phone;
        user.roleId = residentRole.id;
        user.passwordHash = passwordEncoder.encode(password);
        user.locked = false;
        user.approvalStatus = "PENDING";
        user.requestedApartmentCode = (apartmentCode == null || apartmentCode.isBlank()) ? null : apartmentCode;
        user.requestedIdNumber = (idNumber == null || idNumber.isBlank()) ? null : idNumber;
        user.createdAt = LocalDateTime.now();
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);

        auditService.log(user.id, "Đăng ký tài khoản cư dân", "AUTH", user.id,
                "Gửi yêu cầu đăng ký tài khoản " + user.username + " (chờ duyệt)");

        return Common.map("message",
                "Đăng ký thành công! Tài khoản của bạn đang chờ quản trị viên phê duyệt.");
    }

    @GetMapping("/register-options")
    public Map<String, Object> registerOptions() {
        List<Map<String, Object>> buildings = buildingRepository.findAllByOrderByCodeAsc().stream()
                .filter(b -> !"INACTIVE".equalsIgnoreCase(b.status))
                .map(b -> {
                    List<Map<String, Object>> floors = floorRepository.findByBuildingIdOrderByFloorNumberAsc(b.id).stream()
                            .filter(f -> !"INACTIVE".equalsIgnoreCase(f.status))
                            .map(f -> {
                                List<Map<String, Object>> apartments = apartmentRepository.findByFloorId(f.id).stream()
                                        .sorted(Comparator.comparing(a -> a.apartmentCode == null ? "" : a.apartmentCode))
                                        .map(a -> Common.map("id", a.id, "apartmentCode", a.apartmentCode))
                                        .toList();
                                return Common.map("id", f.id, "floorNumber", f.floorNumber, "apartments", apartments);
                            })
                            .filter(f -> !((List<?>) f.get("apartments")).isEmpty())
                            .toList();
                    return Common.map("id", b.id, "code", b.code, "name", b.name, "floors", floors);
                })
                .filter(b -> !((List<?>) b.get("floors")).isEmpty())
                .toList();
        return Common.map("buildings", buildings);
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal AuthUser authUser) {
        UserAccount user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        Resident resident = residentRepository.findByUserId(user.id).orElse(null);
        return Common.map("user", viewService.userView(user),
                "residentId", resident == null ? null : resident.id);
    }

    @PatchMapping("/onboarding")
    public Map<String, Object> updateOnboarding(@AuthenticationPrincipal AuthUser authUser,
                                                @RequestBody OnboardingRequest request) {
        UserAccount user = userRepository.findById(authUser.id())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
        user.hasCompletedOnboarding = request.completed() == null || request.completed();
        user.updatedAt = LocalDateTime.now();
        userRepository.save(user);
        return Common.map("message", "Đã cập nhật trạng thái hướng dẫn", "user", viewService.userView(user));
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
