package com.friendship.service;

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
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public interface AuthService {

    AuthUserDto register(RegisterRequest request, String ipAddress);

    AuthSessionResponse signIn(SignInRequest request, HttpServletRequest httpRequest, HttpServletResponse httpResponse);

    AuthSessionResponse refresh(String rawRefreshToken, HttpServletRequest httpRequest, HttpServletResponse httpResponse);

    MessageResponse signOut(String rawRefreshToken, HttpServletResponse httpResponse, String ipAddress);

    default MessageResponse signOut(
            String rawRefreshToken,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse,
            String ipAddress
    ) {
        return signOut(rawRefreshToken, httpResponse, ipAddress);
    }

    AuthUserDto getCurrentUser();

    MessageResponse forgotPassword(ForgotPasswordRequest request, String ipAddress);

    MessageResponse resetPassword(ResetPasswordRequest request, String ipAddress);

    MessageResponse changePassword(ChangePasswordRequest request, String ipAddress);

    UserProfileDto getProfile();

    UserProfileDto updateProfile(ProfileUpdateRequest request, String ipAddress);
}
