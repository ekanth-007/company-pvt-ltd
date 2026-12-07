package com.friendship.dto.response;

public record LeadConvertResponse(
        LeadDto lead,
        ContactDto contact,
        OrganizationDto organization,
        OpportunityDto opportunity,
        String message
) {
}
