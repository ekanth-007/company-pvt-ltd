package com.friendship.dto.response;

import java.time.Instant;
import java.util.List;

public record UserDto(
        Long id,
        String employeeCode,
        String name,
        String email,
        String role,
        List<String> roles,
        String department,
        String jobTitle,
        String status,
        String phone,
        String timezone,
        Instant lastActiveAt,
        Instant createdAt
) {
}
