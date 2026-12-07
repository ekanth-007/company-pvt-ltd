package com.friendship.dto.response;

import java.time.Instant;

public record CrmActivityDto(
        Long id,
        String type,
        String subject,
        String summary,
        String entityType,
        Long entityId,
        String entityLabel,
        Long ownerId,
        String ownerName,
        Instant occurredAt,
        Instant createdAt
) {
}
