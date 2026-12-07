package com.friendship.dto.response;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record TaskDto(
        Long id,
        String title,
        String description,
        String status,
        String priority,
        Long assigneeId,
        String assigneeName,
        Long projectId,
        String projectName,
        Long milestoneId,
        LocalDate startDate,
        LocalDate dueDate,
        String blockedReason,
        boolean isBlocked,
        boolean isOverdue,
        List<TaskCommentDto> comments,
        List<TaskActivityDto> activityHistory,
        Map<String, Boolean> capabilities,
        Instant createdAt,
        Instant updatedAt
) {
    public record TaskCommentDto(
            Long id,
            String authorName,
            String authorRole,
            String body,
            String visibility,
            Instant createdAt
    ) {
    }

    public record TaskActivityDto(
            Long id,
            String action,
            String summary,
            String actorName,
            String visibility,
            Instant createdAt
    ) {
    }
}
