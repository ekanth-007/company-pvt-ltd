package com.friendship.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.dto.ApiErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException
    ) throws IOException {
        boolean expired = Boolean.TRUE.equals(request.getAttribute("AUTH_TOKEN_EXPIRED"));
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        if (expired) {
            response.setHeader("X-Session-Expired", "true");
        }
        ApiErrorResponse body = ApiErrorResponse.of(
                expired ? "SESSION_EXPIRED" : "UNAUTHORIZED",
                expired
                        ? "Your session has expired. Please sign in again."
                        : "Authentication is required to access this resource.",
                request.getRequestURI()
        );
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
