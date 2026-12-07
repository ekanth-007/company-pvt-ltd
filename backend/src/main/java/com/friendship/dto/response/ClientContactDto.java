package com.friendship.dto.response;

import java.time.Instant;

public record ClientContactDto(
        Long id,
        Long clientId,
        Long organizationId,
        Long userId,
        String fullName,
        String email,
        String phone,
        String jobTitle,
        String department,
        boolean isPrimary,
        String notes,
        Instant createdAt,
        Instant updatedAt
) {
}
