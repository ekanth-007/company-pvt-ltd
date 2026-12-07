package com.friendship.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record LeadConvertRequest(
        Boolean createOpportunity,
        @Size(max = 200) String opportunityTitle,
        @DecimalMin(value = "0.00", message = "Amount must be non-negative") BigDecimal amount,
        @Pattern(regexp = "^[A-Za-z]{3}$", message = "Currency must be a 3-letter code") String currency
) {
}
