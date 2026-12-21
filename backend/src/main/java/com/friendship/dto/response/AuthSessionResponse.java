package com.friendship.dto.response;

public record AuthSessionResponse(
        AuthUserDto user,
        String accessToken,
        String refreshToken,
        String message
) {
    public AuthSessionResponse(AuthUserDto user, String accessToken, String message) {
        this(user, accessToken, null, message);
    }
}
