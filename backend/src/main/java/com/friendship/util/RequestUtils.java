package com.friendship.util;

import jakarta.servlet.http.HttpServletRequest;

public final class RequestUtils {

    private static final int MAX_IP_LENGTH = 64;

    private RequestUtils() {
    }

    public static String resolveClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return truncate(forwarded.split(",")[0].trim(), MAX_IP_LENGTH);
        }
        String remoteAddr = request.getRemoteAddr();
        return remoteAddr != null ? truncate(remoteAddr, MAX_IP_LENGTH) : "unknown";
    }

    private static String truncate(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }
}
