package com.friendship.dto.response;

import java.time.Instant;

public record ContactDto(
        Long id,
        String fullName,
        String email,
        String phone,
        String jobTitle,
        Long organizationId,
        String organizationName,
        OrganizationSummary organization,
        String notes,
        Instant createdAt,
        Instant updatedAt
) {
    public record OrganizationSummary(
            Long id,
            String name,
            String industry
    ) {
    }
}
