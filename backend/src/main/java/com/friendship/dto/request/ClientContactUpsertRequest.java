package com.friendship.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClientContactUpsertRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 150)
        String fullName,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 255)
        String email,

        @Size(max = 40) String phone,
        @Size(max = 120) String jobTitle,
        @Size(max = 100) String department,
        Boolean isPrimary,
        Long userId,
        @Size(max = 2000) String notes
) {
}
