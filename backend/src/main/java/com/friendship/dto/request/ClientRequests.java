package com.friendship.dto.request;

import com.friendship.enums.ApprovalStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public final class ClientRequests {

    private ClientRequests() {
    }

    public record ApprovalCreateRequest(
            @NotNull(message = "Project ID is required")
            Long projectId,

            Long milestoneId,

            @NotBlank(message = "Approval title is required")
            @Size(min = 2, max = 200)
            String title,

            @Size(max = 60)
            String category,

            @Size(max = 2000)
            String summary,

            List<String> deliverables,

            LocalDate dueDate
    ) {
    }

    public record ApprovalDecisionRequest(
            @NotNull(message = "Decision is required")
            ApprovalStatus decision,

            @Size(max = 2000, message = "Comment must be 2000 characters or fewer")
            String comment
    ) {
    }

    public record ClientProfileUpdateRequest(
            @Size(min = 2, max = 150) String contactName,
            @Size(max = 40) String phone,
            @Size(max = 120) String jobTitle,
            @Size(max = 64) String timezone,
            Boolean notifyMilestoneUpdates,
            Boolean notifyDeliverableShared,
            Boolean notifyApprovalRequests,
            Boolean notifyBillingUpdates,
            Boolean notifySupportReplies
    ) {
    }
}
