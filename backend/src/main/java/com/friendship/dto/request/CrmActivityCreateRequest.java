package com.friendship.dto.request;

import com.friendship.enums.ActivityType;
import com.friendship.enums.CrmEntityType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public record CrmActivityCreateRequest(
        @NotNull(message = "Activity type is required")
        ActivityType type,

        @NotBlank(message = "Subject is required")
        @Size(min = 2, max = 200)
        String subject,

        @NotBlank(message = "Summary is required")
        @Size(min = 5, max = 2000)
        String summary,

        CrmEntityType entityType,
        Long entityId,

        @Size(max = 200)
        String entityLabel,

        Long ownerId,
        @Size(max = 120) String ownerName,
        Instant occurredAt
) {
}
