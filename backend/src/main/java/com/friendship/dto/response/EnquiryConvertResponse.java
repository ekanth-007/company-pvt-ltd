package com.friendship.dto.response;

public record EnquiryConvertResponse(
        EnquiryDto enquiry,
        LeadDto lead,
        String message
) {
}
