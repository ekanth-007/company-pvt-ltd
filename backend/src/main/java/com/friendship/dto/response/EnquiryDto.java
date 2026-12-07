package com.friendship.dto.response;

import java.time.Instant;

public record EnquiryDto(
        Long id,
        String referenceCode,
        String name,
        String email,
        String phone,
        String company,
        String serviceInterest,
        String budgetRange,
        String timeline,
        String source,
        String priority,
        String status,
        Long ownerId,
        String ownerName,
        Long convertedLeadId,
        String message,
        String notes,
        boolean consent,
        Instant createdAt,
        Instant updatedAt
) {
}
