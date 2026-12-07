package com.friendship.dto;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
        String code,
        String message,
        Map<String, String> fieldErrors,
        Instant timestamp,
        String path
) {
    public static ApiErrorResponse of(String code, String message, String path) {
        return new ApiErrorResponse(code, message, null, Instant.now(), path);
    }

    public static ApiErrorResponse validation(
            String code,
            String message,
            Map<String, String> fieldErrors,
            String path
    ) {
        return new ApiErrorResponse(code, message, fieldErrors, Instant.now(), path);
    }
}
