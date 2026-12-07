package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrganizationDto(
        Long id,
        String name,
        String industry,
        String status,
        String website,
        String location,
        String size,
        String sizeTier,
        Long accountOwnerId,
        String accountOwner,
        String billingEmail,
        String taxId,
        String notes,
        List<RelatedContactDto> relatedContacts,
        List<RelatedOpportunityDto> relatedOpportunities,
        Instant createdAt,
        Instant updatedAt
) {
    public record RelatedContactDto(
            Long id,
            String fullName,
            String email,
            String phone,
            String jobTitle
    ) {
    }

    public record RelatedOpportunityDto(
            Long id,
            String title,
            String stage,
            BigDecimal amount,
            String currency
    ) {
    }
}
