package com.friendship.dto.response;

import java.time.Instant;
import java.time.LocalDate;

public record MilestoneDto(
        Long id,
        Long projectId,
        String title,
        String status,
        LocalDate dueDate,
        int progressPercent,
        String visibilityScope,
        String deliverableSummary,
        String internalNotes,
        Instant createdAt,
        Instant updatedAt
) {
}
