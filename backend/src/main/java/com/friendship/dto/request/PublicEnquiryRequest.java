package com.friendship.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PublicEnquiryRequest(
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 150, message = "Full name must be between 2 and 150 characters")
        String name,

        @NotBlank(message = "Email address is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 255)
        String email,

        @Size(max = 40, message = "Phone number must be at most 40 characters")
        String phone,

        @Size(max = 200, message = "Company name must be at most 200 characters")
        String company,

        @NotBlank(message = "Service interest is required")
        @Size(max = 150)
        String serviceInterest,

        @Size(max = 80)
        String budgetRange,

        @Size(max = 80)
        String timeline,

        @NotBlank(message = "Project details are required")
        @Size(min = 10, max = 4000, message = "Project details must be between 10 and 4000 characters")
        String message,

        @AssertTrue(message = "Please confirm consent so our team can respond to your enquiry")
        boolean consent
) {
}
