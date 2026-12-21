package com.friendship.controller;

import com.friendship.config.AppProperties;
import com.friendship.dto.MessageResponse;
import com.friendship.dto.request.ChangePasswordRequest;
import com.friendship.dto.request.ForgotPasswordRequest;
import com.friendship.dto.request.ProfileUpdateRequest;
import com.friendship.dto.request.RefreshTokenRequest;
import com.friendship.dto.request.RegisterRequest;
import com.friendship.dto.request.ResetPasswordRequest;
import com.friendship.dto.request.SignInRequest;
import com.friendship.dto.response.AuthSessionResponse;
import com.friendship.dto.response.AuthUserDto;
import com.friendship.dto.response.UserProfileDto;
import com.friendship.service.AuthService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication & Profile", description = "Authentication, JWT cookies, refresh rotation, password recovery, and profile endpoints")
public class AuthController {

    private final AuthService authService;
    private final AppProperties appProperties;

    @PostMapping("/register")
    @Operation(summary = "Register a new client portal user")
    public ResponseEntity<AuthUserDto> register(
            @Valid @RequestBody RegisterRequest request,
            HttpServletRequest httpRequest
    ) {
        AuthUserDto created = authService.register(request, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/sign-in")
    @Operation(summary = "Authenticate user and issue JWT access + refresh HttpOnly cookies")
    public ResponseEntity<AuthSessionResponse> signIn(
            @Valid @RequestBody SignInRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        return ResponseEntity.ok(authService.signIn(request, httpRequest, httpResponse));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh token and issue a fresh access token")
    public ResponseEntity<AuthSessionResponse> refresh(
            @RequestBody(required = false) RefreshTokenRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String bodyToken = request != null ? request.refreshToken() : null;
        return ResponseEntity.ok(authService.refresh(bodyToken, httpRequest, httpResponse));
    }

    @PostMapping("/sign-out")
    @Operation(summary = "Revoke active refresh session and clear authentication cookies")
    public ResponseEntity<MessageResponse> signOut(
            @RequestBody(required = false) RefreshTokenRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String rawRefreshToken = resolveBodyOrCookieRefreshToken(request, httpRequest);
        return ResponseEntity.ok(authService.signOut(
                rawRefreshToken,
                httpRequest,
                httpResponse,
                RequestUtils.resolveClientIp(httpRequest)
        ));
    }

    @GetMapping("/me")
    @Operation(summary = "Get the currently authenticated user's session profile and permissions")
    public ResponseEntity<AuthUserDto> me() {
        return ResponseEntity.ok(authService.getCurrentUser());
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Request a password reset email")
    public ResponseEntity<MessageResponse> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(authService.forgotPassword(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Reset password using a one-time recovery token")
    public ResponseEntity<MessageResponse> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(authService.resetPassword(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/change-password")
    @Operation(summary = "Change password for the currently authenticated user")
    public ResponseEntity<MessageResponse> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(authService.changePassword(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/profile")
    @Operation(summary = "Get full profile and notification preferences for the authenticated user")
    public ResponseEntity<UserProfileDto> getProfile() {
        return ResponseEntity.ok(authService.getProfile());
    }

    @PutMapping("/profile")
    @Operation(summary = "Update profile metadata and notification preferences for the authenticated user")
    public ResponseEntity<UserProfileDto> updateProfile(
            @Valid @RequestBody ProfileUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(authService.updateProfile(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    private String resolveBodyOrCookieRefreshToken(RefreshTokenRequest request, HttpServletRequest httpRequest) {
        if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
            return request.refreshToken().trim();
        }
        if ("tab".equalsIgnoreCase(httpRequest.getHeader("X-Auth-Mode"))) {
            return null;
        }
        Cookie[] cookies = httpRequest.getCookies();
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
}
