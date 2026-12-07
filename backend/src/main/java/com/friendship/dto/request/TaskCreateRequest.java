package com.friendship.dto.request;

import com.friendship.enums.PriorityLevel;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.VisibilityScope;
import jakarta.validation.constraints.NotBlank;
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
            @Size(max = 500) String note
    ) {
    }

    public record TaskCommentRequest(
            @NotBlank(message = "Comment body is required")
            @Size(min = 2, max = 2000)
            String body,
            VisibilityScope visibility
    ) {
    }
}
