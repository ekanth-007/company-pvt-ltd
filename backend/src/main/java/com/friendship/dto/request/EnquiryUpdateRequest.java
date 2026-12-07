package com.friendship.dto.request;

import com.friendship.enums.EnquiryStatus;
import com.friendship.enums.PriorityLevel;
import jakarta.validation.constraints.Size;

public record EnquiryUpdateRequest(
        EnquiryStatus status,
        PriorityLevel priority,
        Long ownerId,
        @Size(max = 120) String ownerName,
        @Size(max = 2000) String notes
) {
}
