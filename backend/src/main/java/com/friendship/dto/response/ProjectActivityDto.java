package com.friendship.dto.response;

import java.time.Instant;

public record ProjectActivityDto(
        Long id,
        Long projectId,
        String action,
        String title,
        String summary,
        String actorName,
        String visibilityScope,
        Instant occurredAt
) {
}
