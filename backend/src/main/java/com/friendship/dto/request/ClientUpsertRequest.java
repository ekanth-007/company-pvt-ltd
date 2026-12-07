package com.friendship.dto.request;

import com.friendship.enums.OrganizationStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ClientUpsertRequest(
        @NotBlank(message = "Client name is required")
        @Size(min = 2, max = 200)
        String name,

        @NotBlank(message = "Industry is required")
        @Size(min = 2, max = 120)
        String industry,

        OrganizationStatus status,

        @Size(max = 255)
        @Pattern(regexp = "^$|^(https?://).+$", message = "Website must start with http:// or https://")
        String website,

        @Size(max = 150) String location,
        Long accountOwnerId,
        @Size(max = 150) String accountOwner,
        @Email(message = "Enter a valid billing email") @Size(max = 255) String billingEmail,
        @Size(max = 60) String taxId,
        @Size(max = 2000) String notes
) {
}
