package com.friendship.dto.response;

public record AuthSessionResponse(
        AuthUserDto user,
        String accessToken,
        String message
) {
}
