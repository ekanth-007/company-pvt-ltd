package com.friendship.dto.request;

import com.friendship.enums.MilestoneStatus;
import com.friendship.enums.VisibilityScope;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record MilestoneUpsertRequest(
        @NotBlank(message = "Milestone title is required")
        @Size(min = 2, max = 200)
        String title,

        MilestoneStatus status,
        LocalDate dueDate,

        @Min(0) @Max(100) Integer progressPercent,

        VisibilityScope visibilityScope,

        @Size(max = 2000) String deliverableSummary,
        @Size(max = 2000) String internalNotes
) {
}
