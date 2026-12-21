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
        // Rely strictly on servlet remoteAddr (populated by trusted ForwardedHeaderFilter / proxy config only)
        // so untrusted clients cannot spoof X-Forwarded-For to bypass rate limits.
        String remoteAddr = request.getRemoteAddr();
        return remoteAddr != null && !remoteAddr.isBlank() ? truncate(remoteAddr.trim(), MAX_IP_LENGTH) : "unknown";
    }

    private static String truncate(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }
}
