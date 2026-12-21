package com.friendship.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.config.AppProperties;
import com.friendship.dto.ApiErrorResponse;
import com.friendship.util.RequestUtils;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@RequiredArgsConstructor
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MS = 60_000L;

    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;
    private final Map<String, WindowCounter> counters = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        int limit = resolveLimit(path, request.getMethod());
        if (limit <= 0) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientKey = RequestUtils.resolveClientIp(request) + ":" + path;
        long now = Instant.now().toEpochMilli();
        WindowCounter counter = counters.compute(clientKey, (k, existing) -> {
            if (existing == null || now - existing.windowStartMs >= WINDOW_MS) {
                return new WindowCounter(now, 1);
            }
            existing.count += 1;
            return existing;
        });

        if (counter.count > limit) {
            response.setStatus(429);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            objectMapper.writeValue(
                    response.getOutputStream(),
                    ApiErrorResponse.of(
                            "RATE_LIMIT_EXCEEDED",
                            "Too many requests. Please wait a minute before trying again.",
                            path
                    )
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private int resolveLimit(String path, String method) {
        if (!"POST".equalsIgnoreCase(method)) {
            return -1;
        }
        if ("/api/auth/sign-in".equals(path)
                || "/api/auth/register".equals(path)
                || "/api/auth/forgot-password".equals(path)
                || "/api/auth/reset-password".equals(path)) {
            return appProperties.getRateLimit().getAuthRequestsPerMinute();
        }
        if ("/api/public/enquiries".equals(path)) {
            return appProperties.getRateLimit().getPublicEnquiryPerMinute();
        }
        if ("/api/v1/payments/create-order".equals(path)
                || "/api/v1/payments/create-checkout-session".equals(path)
                || "/api/v1/payments/verify".equals(path)
                || "/api/client/payments".equals(path)
                || "/api/billing/payments".equals(path)
                || (path.startsWith("/api/client/invoices/") && path.endsWith("/payments"))
                || (path.startsWith("/api/billing/invoices/") && path.endsWith("/payments"))) {
            return appProperties.getRateLimit().getPaymentRequestsPerMinute();
        }
        return -1;
    }

    public void clearAllBuckets() {
        counters.clear();
    }

    private static final class WindowCounter {
        private final long windowStartMs;
        private int count;

        private WindowCounter(long windowStartMs, int count) {
            this.windowStartMs = windowStartMs;
            this.count = count;
        }
    }
}
