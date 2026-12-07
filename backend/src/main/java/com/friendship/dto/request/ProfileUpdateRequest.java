package com.friendship.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.Map;

public record ProfileUpdateRequest(
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 150)
        String name,

        @Size(max = 40)
        String phone,

        @Size(max = 100)
        String department,

        @Size(max = 120)
        String jobTitle,

        @Size(max = 64)
        String timezone,

        Map<String, Boolean> preferences
) {
}
