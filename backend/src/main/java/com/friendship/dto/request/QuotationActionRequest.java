package com.friendship.dto.request;

import jakarta.validation.constraints.Size;

public record QuotationActionRequest(
        @Size(max = 1000) String comment,
        @Size(max = 1000) String note
) {
}
