package com.friendship.dto.request;

import com.friendship.enums.ProjectStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ProjectUpsertRequest(
        @Size(max = 40) String code,

        @NotBlank(message = "Project name is required")
        @Size(min = 2, max = 200)
        String name,

        Long clientId,
        Long organizationId,
        @Size(max = 200) String clientName,

        Long ownerId,
        @Size(max = 150) String ownerName,

        ProjectStatus status,
        LocalDate startDate,
        LocalDate targetEndDate,

        @Min(0) @Max(100) Integer progressPercent,

        @Size(max = 4000) String summary,
        @Size(max = 4000) String internalNotes,

        List<Long> memberUserIds,
        List<ProjectMemberInput> members,

        @DecimalMin(value = "0.0", message = "Budget amount cannot be negative") BigDecimal budgetAmount,
        @Size(max = 10) String currency,
        @Size(max = 8000) String requirementsText
) {
    public record ProjectMemberInput(Long userId, @Size(max = 80) String roleLabel) {
    }
}
