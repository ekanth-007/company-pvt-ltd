package com.friendship.dto.request;

import com.friendship.enums.PriorityLevel;
import com.friendship.enums.TaskReviewDecision;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.VisibilityScope;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record TaskCreateRequest(
        @NotBlank(message = "Task title is required")
        @Size(min = 2, max = 200)
        String title,

        @Size(max = 4000) String description,
        TaskStatus status,
        PriorityLevel priority,
        Long projectId,
        Long milestoneId,
        Long assigneeId,
        @Size(max = 150) String assigneeName,
        LocalDate startDate,
        LocalDate dueDate,
        @Size(max = 1000) String blockedReason
) {
    public record TaskPatchRequest(
            @Size(min = 2, max = 200) String title,
            @Size(max = 4000) String description,
            TaskStatus status,
            PriorityLevel priority,
            Long projectId,
            Long milestoneId,
            Long assigneeId,
            @Size(max = 150) String assigneeName,
            LocalDate startDate,
            LocalDate dueDate,
            @Size(max = 1000) String blockedReason,
            @Size(max = 500) String note,
            @Min(0) @Max(100) Integer progressPercent
    ) {
    }

    public record TaskCommentRequest(
            @NotBlank(message = "Comment body is required")
            @Size(min = 2, max = 2000)
            String body,
            VisibilityScope visibility
    ) {
    }

    public record TaskReviewRequest(
            @NotNull(message = "Review decision is required")
            TaskReviewDecision decision,
            @Size(max = 4000)
            String feedback
    ) {
    }

    public record TaskSubmitRequest(
            @Min(0) @Max(100) Integer progressPercent,
            @Size(max = 2000) String summary,
            @Size(max = 500) String deliverableLink
    ) {
    }
}
