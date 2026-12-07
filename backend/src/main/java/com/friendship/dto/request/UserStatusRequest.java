package com.friendship.dto.request;

import com.friendship.enums.UserStatus;
import jakarta.validation.constraints.NotNull;

public record UserStatusRequest(
        @NotNull(message = "Status is required")
        UserStatus status
) {
}
