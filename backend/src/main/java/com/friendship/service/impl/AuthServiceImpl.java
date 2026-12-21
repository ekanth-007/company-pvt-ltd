package com.friendship.service.impl;

import com.friendship.config.AppProperties;
import com.friendship.dto.MessageResponse;
import com.friendship.dto.request.ChangePasswordRequest;
import com.friendship.dto.request.ForgotPasswordRequest;
import com.friendship.dto.request.ProfileUpdateRequest;
import com.friendship.dto.request.RegisterRequest;
import com.friendship.dto.request.ResetPasswordRequest;
import com.friendship.dto.request.SignInRequest;
import com.friendship.dto.response.AuthSessionResponse;
import com.friendship.dto.response.AuthUserDto;
import com.friendship.dto.response.UserProfileDto;
import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.PasswordResetToken;
import com.friendship.entity.RefreshToken;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.DuplicateResourceException;
import com.friendship.exception.LateLoginDeniedException;
import com.friendship.exception.SessionExpiredException;
import com.friendship.exception.UnauthorizedException;
import com.friendship.mapper.AuthMapper;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.PasswordResetTokenRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.CustomUserDetails;
import com.friendship.security.JwtService;
import com.friendship.security.SecurityUtils;
import com.friendship.service.AttendanceMonitoringService;
import com.friendship.service.AuditLogService;
import com.friendship.service.AuthService;
import com.friendship.util.HashUtils;
import com.friendship.util.RequestUtils;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private static final long PASSWORD_RESET_TTL_SECONDS = 1800L;
    private static final int MAX_FAILED_SIGNIN_ATTEMPTS = 8;
    private static final long ACCOUNT_LOCKOUT_SECONDS = 900L;

    private final Map<String, FailedSignInWindow> failedSignInWindows = new ConcurrentHashMap<>();

    private final UserRepository userRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthMapper authMapper;
    private final AuditLogService auditLogService;
    private final AttendanceMonitoringService attendanceMonitoringService;
    private final ClientOrganizationResolver clientOrganizationResolver;
    private final AppProperties appProperties;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Override
    @Transactional
    public AuthUserDto register(RegisterRequest request, String ipAddress) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists.");
        }

        Role clientRole = roleRepository.findByCode(RoleCode.CLIENT)
                .orElseThrow(() -> new IllegalStateException("CLIENT role missing from database"));

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.name().trim());
        user.setPhone(trimToNull(request.phone()));
        user.setDepartment(trimToNull(request.department()));
        user.setJobTitle(trimToNull(request.jobTitle()));
        user.setStatus(UserStatus.ACTIVE);
        user.setRoles(new HashSet<>(Set.of(clientRole)));

        User saved = userRepository.save(user);
        clientOrganizationResolver.ensureOrganizationForClientUser(saved);
        auditLogService.record(saved, "AUTH_REGISTER", "USER", String.valueOf(saved.getId()), null, ipAddress);
        return authMapper.toAuthUserDto(saved, null);
    }

    @Override
    @Transactional(noRollbackFor = {UnauthorizedException.class, LateLoginDeniedException.class})
    public AuthSessionResponse signIn(
            SignInRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String rawIdentifier = request.email().trim();
        String normalizedIdentifier = rawIdentifier.toLowerCase();
        Instant now = Instant.now();
        if (isAccountLocked(normalizedIdentifier, now)) {
            auditLogService.record(null, "AUTH_SIGN_IN_LOCKED", "USER", normalizedIdentifier, null, RequestUtils.resolveClientIp(httpRequest));
            throw new UnauthorizedException("Too many failed sign-in attempts. Please try again later or reset your password.");
        }

        User user = resolveUserForSignIn(rawIdentifier)
                .orElseThrow(() -> {
                    recordFailedSignInAttempt(normalizedIdentifier, now);
                    auditLogService.record(null, "AUTH_SIGN_IN_FAILED", "USER", normalizedIdentifier, null, RequestUtils.resolveClientIp(httpRequest));
                    return new UnauthorizedException("Invalid email/employee ID or password.");
                });

        String canonicalEmail = user.getEmail().toLowerCase();
        if (!canonicalEmail.equals(normalizedIdentifier) && isAccountLocked(canonicalEmail, now)) {
            auditLogService.record(null, "AUTH_SIGN_IN_LOCKED", "USER", canonicalEmail, null, RequestUtils.resolveClientIp(httpRequest));
            throw new UnauthorizedException("Too many failed sign-in attempts. Please try again later or reset your password.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            recordFailedSignInAttempt(normalizedIdentifier, now);
            if (!canonicalEmail.equals(normalizedIdentifier)) {
                recordFailedSignInAttempt(canonicalEmail, now);
            }
            auditLogService.record(null, "AUTH_SIGN_IN_FAILED", "USER", canonicalEmail, null, RequestUtils.resolveClientIp(httpRequest));
            throw new UnauthorizedException("Invalid email/employee ID or password.");
        }
        failedSignInWindows.remove(normalizedIdentifier);
        failedSignInWindows.remove(canonicalEmail);

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new UnauthorizedException("Your account is " + user.getStatus().name().toLowerCase() + ".");
        }

        attendanceMonitoringService.enforceEmployeeLoginPolicyAndRecordAttendance(
                user,
                RequestUtils.resolveClientIp(httpRequest),
                httpRequest != null ? httpRequest.getHeader("User-Agent") : null
        );

        user.setLastActiveAt(Instant.now());
        userRepository.saveAndFlush(user);

        boolean tabMode = isTabAuthMode(httpRequest);
        String familyId = UUID.randomUUID().toString();
        SessionTokens tokens = issueSessionTokens(user, familyId, httpRequest);
        if (!tabMode) {
            writeAuthCookies(httpResponse, tokens.accessToken(), tokens.rawRefreshToken());
        }

        auditLogService.record(user, "AUTH_SIGN_IN", "USER", String.valueOf(user.getId()), null, RequestUtils.resolveClientIp(httpRequest));

        AuthUserDto userDto = authMapper.toAuthUserDto(user, resolveOrgName(user), resolveEmployeeCode(user));
        return new AuthSessionResponse(
                userDto,
                tokens.accessToken(),
                tabMode ? tokens.rawRefreshToken() : null,
                "Signed in successfully."
        );
    }

    @Override
    @Transactional(noRollbackFor = {SessionExpiredException.class, UnauthorizedException.class})
    public AuthSessionResponse refresh(
            String bodyRefreshToken,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        boolean tabMode = isTabAuthMode(httpRequest);
        String rawRefreshToken = resolveRefreshToken(bodyRefreshToken, httpRequest, tabMode);
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new SessionExpiredException("Refresh token is missing or expired.");
        }

        String tokenHash = HashUtils.sha256Hex(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new SessionExpiredException("Refresh token is invalid or expired."));

        Instant now = Instant.now();
        if (existing.getRevokedAt() != null) {
            // Refresh token reuse detection: revoke entire token family immediately
            refreshTokenRepository.revokeFamily(existing.getFamilyId(), now);
            if (!tabMode) {
                clearAuthCookies(httpResponse);
            }
            auditLogService.record(
                    existing.getUser(),
                    "AUTH_REFRESH_REUSE_DETECTED",
                    "REFRESH_TOKEN",
                    existing.getFamilyId(),
                    null,
                    RequestUtils.resolveClientIp(httpRequest)
            );
            throw new SessionExpiredException("Session invalidated due to refresh token reuse. Please sign in again.");
        }

        if (existing.getExpiresAt().isBefore(now)) {
            existing.setRevokedAt(now);
            refreshTokenRepository.save(existing);
            if (!tabMode) {
                clearAuthCookies(httpResponse);
            }
            throw new SessionExpiredException("Your session has expired. Please sign in again.");
        }

        User user = existing.getUser();
        if (user.getDeletedAt() != null || user.getStatus() != UserStatus.ACTIVE) {
            refreshTokenRepository.revokeFamily(existing.getFamilyId(), now);
            if (!tabMode) {
                clearAuthCookies(httpResponse);
            }
            throw new UnauthorizedException("Account is no longer active.");
        }

        SessionTokens rotated = issueSessionTokens(user, existing.getFamilyId(), httpRequest);
        existing.setRevokedAt(now);
        existing.setReplacedByTokenHash(HashUtils.sha256Hex(rotated.rawRefreshToken()));
        refreshTokenRepository.save(existing);

        if (!tabMode) {
            writeAuthCookies(httpResponse, rotated.accessToken(), rotated.rawRefreshToken());
        }
        AuthUserDto userDto = authMapper.toAuthUserDto(user, resolveOrgName(user), resolveEmployeeCode(user));
        return new AuthSessionResponse(
                userDto,
                rotated.accessToken(),
                tabMode ? rotated.rawRefreshToken() : null,
                "Session refreshed."
        );
    }

    @Override
    @Transactional
    public MessageResponse signOut(String bodyRefreshToken, HttpServletResponse httpResponse, String ipAddress) {
        return signOut(bodyRefreshToken, null, httpResponse, ipAddress);
    }

    @Override
    @Transactional
    public MessageResponse signOut(
            String bodyRefreshToken,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse,
            String ipAddress
    ) {
        boolean tabMode = isTabAuthMode(httpRequest);
        User actor = SecurityUtils.getCurrentUser()
                .flatMap(d -> userRepository.findById(d.getId()))
                .orElse(null);

        if (bodyRefreshToken != null && !bodyRefreshToken.isBlank()) {
            refreshTokenRepository.findByTokenHash(HashUtils.sha256Hex(bodyRefreshToken))
                    .ifPresent(token -> refreshTokenRepository.revokeFamily(token.getFamilyId(), Instant.now()));
        } else if (!tabMode && actor != null) {
            refreshTokenRepository.revokeAllForUser(actor.getId(), Instant.now());
        }

        if (!tabMode) {
            clearAuthCookies(httpResponse);
        }
        if (actor != null) {
            auditLogService.record(actor, "AUTH_SIGN_OUT", "USER", String.valueOf(actor.getId()), null, ipAddress);
        }
        return new MessageResponse("Signed out successfully.");
    }

    @Override
    @Transactional(readOnly = true)
    public AuthUserDto getCurrentUser() {
        CustomUserDetails details = SecurityUtils.requireCurrentUser();
        User user = userRepository.findById(details.getId())
                .filter(u -> u.getDeletedAt() == null && u.getStatus() == UserStatus.ACTIVE)
                .orElseThrow(() -> new UnauthorizedException("Authenticated user not found or inactive."));
        return authMapper.toAuthUserDto(user, resolveOrgName(user), resolveEmployeeCode(user));
    }

    @Override
    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest request, String ipAddress) {
        String email = request.email().trim().toLowerCase();
        userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(email)
                .filter(u -> u.getStatus() == UserStatus.ACTIVE)
                .ifPresent(user -> {
                    Instant now = Instant.now();
                    passwordResetTokenRepository.invalidateAllForUser(user.getId(), now);

                    String rawToken = HashUtils.generateOpaqueToken(32);
                    PasswordResetToken resetToken = new PasswordResetToken();
                    resetToken.setUser(user);
                    resetToken.setTokenHash(HashUtils.sha256Hex(rawToken));
                    resetToken.setExpiresAt(now.plusSeconds(PASSWORD_RESET_TTL_SECONDS));
                    passwordResetTokenRepository.save(resetToken);

                    sendResetEmailBestEffort(user.getEmail(), rawToken);
                    auditLogService.record(user, "AUTH_FORGOT_PASSWORD", "USER", String.valueOf(user.getId()), null, ipAddress);
                });

        return new MessageResponse(
                "If an account matches that email, password recovery instructions have been sent."
        );
    }

    @Override
    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest request, String ipAddress) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new BusinessRuleException("VALIDATION_ERROR", "Passwords do not match.");
        }

        String tokenHash = HashUtils.sha256Hex(request.token().trim());
        PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessRuleException("INVALID_TOKEN", "Password reset token is invalid."));

        Instant now = Instant.now();
        if (resetToken.getUsedAt() != null || resetToken.getExpiresAt().isBefore(now)) {
            throw new BusinessRuleException("INVALID_TOKEN", "Password reset token has expired or already been used.");
        }

        User user = resetToken.getUser();
        if (user.getDeletedAt() != null || user.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessRuleException("ACCOUNT_INACTIVE", "Cannot reset password for an inactive or deleted account.");
        }
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        userRepository.save(user);

        resetToken.setUsedAt(now);
        passwordResetTokenRepository.save(resetToken);

        refreshTokenRepository.revokeAllForUser(user.getId(), now);
        auditLogService.record(user, "AUTH_RESET_PASSWORD", "USER", String.valueOf(user.getId()), null, ipAddress);

        return new MessageResponse("Your password has been reset. You can now sign in.");
    }

    @Override
    @Transactional
    public MessageResponse changePassword(ChangePasswordRequest request, String ipAddress) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new BusinessRuleException("VALIDATION_ERROR", "New passwords do not match.");
        }

        CustomUserDetails details = SecurityUtils.requireCurrentUser();
        User user = userRepository.findById(details.getId())
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> new UnauthorizedException("User not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("INVALID_PASSWORD", "Current password is incorrect.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        refreshTokenRepository.revokeAllForUser(user.getId(), Instant.now());
        auditLogService.record(user, "AUTH_CHANGE_PASSWORD", "USER", String.valueOf(user.getId()), null, ipAddress);

        return new MessageResponse("Password updated successfully.");
    }

    @Override
    @Transactional(readOnly = true)
    public UserProfileDto getProfile() {
        CustomUserDetails details = SecurityUtils.requireCurrentUser();
        User user = userRepository.findById(details.getId())
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> new UnauthorizedException("User not found."));
        return authMapper.toUserProfileDto(user);
    }

    @Override
    @Transactional
    public UserProfileDto updateProfile(ProfileUpdateRequest request, String ipAddress) {
        CustomUserDetails details = SecurityUtils.requireCurrentUser();
        User user = userRepository.findById(details.getId())
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> new UnauthorizedException("User not found."));

        user.setFullName(request.name().trim());
        user.setPhone(trimToNull(request.phone()));
        user.setDepartment(trimToNull(request.department()));
        user.setJobTitle(trimToNull(request.jobTitle()));
        if (request.timezone() != null && !request.timezone().isBlank()) {
            user.setTimezone(request.timezone().trim());
        }
        if (request.preferences() != null) {
            user.setPreferencesJson(authMapper.writePreferences(request.preferences()));
        }

        User saved = userRepository.save(user);
        auditLogService.record(saved, "AUTH_PROFILE_UPDATED", "USER", String.valueOf(saved.getId()), null, ipAddress);
        return authMapper.toUserProfileDto(saved);
    }

    private SessionTokens issueSessionTokens(User user, String familyId, HttpServletRequest request) {
        CustomUserDetails details = new CustomUserDetails(user);
        String accessToken = jwtService.generateAccessToken(details);
        String rawRefreshToken = HashUtils.generateOpaqueToken(48);

        RefreshToken refreshEntity = new RefreshToken();
        refreshEntity.setUser(user);
        refreshEntity.setTokenHash(HashUtils.sha256Hex(rawRefreshToken));
        refreshEntity.setFamilyId(familyId);
        refreshEntity.setExpiresAt(Instant.now().plusMillis(appProperties.getJwt().getRefreshExpirationMs()));
        refreshEntity.setUserAgent(truncate(request.getHeader("User-Agent"), 255));
        refreshEntity.setIpAddress(RequestUtils.resolveClientIp(request));
        refreshTokenRepository.save(refreshEntity);

        return new SessionTokens(accessToken, rawRefreshToken);
    }

    private void writeAuthCookies(HttpServletResponse response, String accessToken, String rawRefreshToken) {
        ResponseCookie accessCookie = ResponseCookie.from(appProperties.getCookie().getAccessName(), accessToken)
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path("/")
                .maxAge(Duration.ofMillis(appProperties.getJwt().getAccessExpirationMs()))
                .build();

        ResponseCookie refreshCookie = ResponseCookie.from(appProperties.getCookie().getRefreshName(), rawRefreshToken)
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path("/api/auth")
                .maxAge(Duration.ofMillis(appProperties.getJwt().getRefreshExpirationMs()))
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, accessCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, refreshCookie.toString());
    }

    private void clearAuthCookies(HttpServletResponse response) {
        ResponseCookie accessCookie = ResponseCookie.from(appProperties.getCookie().getAccessName(), "")
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path("/")
                .maxAge(0)
                .build();

        ResponseCookie refreshCookie = ResponseCookie.from(appProperties.getCookie().getRefreshName(), "")
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path("/api/auth")
                .maxAge(0)
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, accessCookie.toString());
        response.addHeader(HttpHeaders.SET_COOKIE, refreshCookie.toString());
    }

    private boolean isTabAuthMode(HttpServletRequest request) {
        return request != null && "tab".equalsIgnoreCase(request.getHeader("X-Auth-Mode"));
    }

    private String resolveRefreshToken(String bodyToken, HttpServletRequest request, boolean tabMode) {
        if (bodyToken != null && !bodyToken.isBlank()) {
            return bodyToken.trim();
        }
        if (tabMode || request == null) {
            return null;
        }
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        String cookieName = appProperties.getCookie().getRefreshName();
        for (Cookie cookie : cookies) {
            if (cookieName.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue().trim();
            }
        }
        return null;
    }

    private void sendResetEmailBestEffort(String toEmail, String rawToken) {
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(appProperties.getMail().getFrom());
            msg.setTo(toEmail);
            msg.setSubject("Friendship Platform — Password Reset");
            msg.setText("Use the following link to reset your password:\n"
                    + appProperties.getMail().getFrontendBaseUrl()
                    + "/auth/reset-password?token="
                    + rawToken);
            sender.send(msg);
        } catch (Exception ex) {
            log.warn("Password reset email delivery skipped/failed for {}: {}", toEmail, ex.getMessage());
        }
    }

    private java.util.Optional<User> resolveUserForSignIn(String rawIdentifier) {
        if (rawIdentifier.contains("@")) {
            return userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(rawIdentifier.toLowerCase());
        }
        return employeeProfileRepository.findByEmployeeCodeIgnoreCaseAndUserDeletedAtIsNull(rawIdentifier)
                .map(EmployeeProfile::getUser)
                .filter(u -> u.getRoles() != null
                        && u.getRoles().stream().anyMatch(r -> r.getCode() != RoleCode.CLIENT));
    }

    private String resolveEmployeeCode(User user) {
        boolean isClient = user.getRoles().stream().anyMatch(r -> r.getCode() == RoleCode.CLIENT);
        if (isClient) {
            return null;
        }
        return employeeProfileRepository.findByUserId(user.getId())
                .map(EmployeeProfile::getEmployeeCode)
                .orElse(null);
    }

    private boolean isAccountLocked(String key, Instant now) {
        FailedSignInWindow lockWindow = failedSignInWindows.get(key);
        return lockWindow != null && lockWindow.isLockedAt(now);
    }

    private String resolveOrgName(User user) {
        boolean isClient = user.getRoles().stream().anyMatch(r -> r.getCode() == RoleCode.CLIENT);
        return isClient ? null : "Friendship";
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String truncate(String value, int maxLen) {
        if (value == null) return null;
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    private void recordFailedSignInAttempt(String email, Instant now) {
        failedSignInWindows.compute(email, (key, existing) -> {
            if (existing == null || existing.windowExpiredAt(now)) {
                return new FailedSignInWindow(now, 1);
            }
            existing.attempts += 1;
            return existing;
        });
    }

    private static final class FailedSignInWindow {
        private final Instant windowStart;
        private int attempts;

        private FailedSignInWindow(Instant windowStart, int attempts) {
            this.windowStart = windowStart;
            this.attempts = attempts;
        }

        private boolean windowExpiredAt(Instant now) {
            return windowStart.plusSeconds(ACCOUNT_LOCKOUT_SECONDS).isBefore(now);
        }

        private boolean isLockedAt(Instant now) {
            return !windowExpiredAt(now) && attempts >= MAX_FAILED_SIGNIN_ATTEMPTS;
        }
    }

    private record SessionTokens(String accessToken, String rawRefreshToken) {}
}
