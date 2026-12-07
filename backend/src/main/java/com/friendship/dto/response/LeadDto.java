package com.friendship.dto.response;

import java.time.Instant;

public record LeadDto(
        Long id,
        Long organizationId,
        String organizationName,
        Long ownerId,
        String ownerName,
        String name,
        String email,
        String phone,
        String company,
        String serviceInterest,
        String source,
        String status,
        String priority,
        Integer qualificationScore,
        String timeline,
        String qualificationNotes,
        String convertedEntitySummary,
        Instant createdAt,
        Instant updatedAt
) {
}
