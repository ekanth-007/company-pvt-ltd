package com.friendship.dto.request;

import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UserUpsertRequest(
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 150)
        String name,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 255)
        String email,

        @NotNull(message = "Role is required")
        RoleCode role,

        @Size(max = 100)
        String department,

        @Size(max = 120)
        String jobTitle,

        UserStatus status,

        @Size(min = 8, max = 128, message = "Password must be between 8 and 128 characters")
        String password
) {
}
