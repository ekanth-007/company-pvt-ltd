package com.friendship.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public record QuotationSendRequest(
        @Email(message = "Enter a valid recipient email")
        @Size(max = 255)
        String recipientEmail,

        @Size(max = 1000)
        String message
) {
}
