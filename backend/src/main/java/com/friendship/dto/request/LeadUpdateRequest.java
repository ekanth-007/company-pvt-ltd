package com.friendship.dto.request;

import com.friendship.enums.LeadStatus;
import com.friendship.enums.PriorityLevel;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record LeadUpdateRequest(
        @Size(min = 2, max = 150) String name,
        @Email(message = "Enter a valid email address") @Size(max = 255) String email,
        @Size(max = 40) String phone,
        @Size(max = 200) String company,
        @Size(max = 150) String serviceInterest,
        @Size(max = 80) String source,
        LeadStatus status,
        PriorityLevel priority,
        Long ownerId,
        @Size(max = 120) String ownerName,
        @Min(value = 0, message = "Minimum score is 0")
        @Max(value = 100, message = "Max score is 100")
        Integer qualificationScore,
        @Size(max = 80) String timeline,
        @Size(max = 2000) String qualificationNotes
) {
}
