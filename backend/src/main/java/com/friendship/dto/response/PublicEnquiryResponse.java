package com.friendship.dto.response;

import java.time.Instant;

public record PublicEnquiryResponse(
        Long id,
        String referenceId,
        String referenceCode,
        String status,
        Instant createdAt,
        String message
) {
}
