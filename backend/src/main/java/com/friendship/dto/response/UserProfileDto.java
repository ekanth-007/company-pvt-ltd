package com.friendship.dto.response;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record UserProfileDto(
        Long id,
        String name,
        String email,
        String role,
        List<String> permissionsSummary,
        String phone,
        String jobTitle,
        String department,
        String timezone,
        Instant lastSignInAt,
        Instant updatedAt,
        Map<String, Boolean> preferences
) {
}
