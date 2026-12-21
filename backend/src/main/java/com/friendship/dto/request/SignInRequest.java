package com.friendship.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignInRequest(
        @NotBlank(message = "Email or Employee ID is required")
        @Size(max = 255)
        String email,

        @NotBlank(message = "Password is required")
        String password
) {
}
