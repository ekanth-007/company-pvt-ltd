package com.friendship.dto.request;

import com.friendship.enums.PriorityLevel;
import com.friendship.enums.SupportMessageType;
import com.friendship.enums.SupportStatus;
import com.friendship.enums.VisibilityScope;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class SupportRequests {

    private SupportRequests() {
    }

    public record ClientTicketCreateRequest(
            @NotBlank(message = "Subject is required")
            @Size(min = 4, max = 160, message = "Subject must be between 4 and 160 characters")
            String subject,

            @NotNull(message = "Priority is required")
            PriorityLevel priority,

            @Size(max = 80)
            String category,

            @Size(max = 120)
            String projectId,
            Long organizationId,

            @NotBlank(message = "Description is required")
            @Size(min = 10, max = 3000, message = "Description must be between 10 and 3000 characters")
            String description
    ) {
    }

    public record ClientTicketReplyRequest(
            @NotBlank(message = "Reply message is required")
            @Size(min = 2, max = 2000, message = "Reply must be between 2 and 2000 characters")
            String message
    ) {
    }

    public record StaffTicketMessageRequest(
            @NotNull(message = "Message type is required (CLIENT_REPLY or INTERNAL_NOTE)")
            SupportMessageType messageType,

            VisibilityScope visibility,

            @NotBlank(message = "Message content is required")
            @Size(min = 2, max = 3000)
            String message
    ) {
    }

    public record SupportTicketMetaPatchRequest(
            SupportStatus status,
            PriorityLevel priority
    ) {
    }

    public record SupportTicketAssignRequest(
            @NotNull(message = "Assignee ID is required")
            Long assigneeId,

            @Size(max = 500)
            String assignmentNote
    ) {
    }
}
