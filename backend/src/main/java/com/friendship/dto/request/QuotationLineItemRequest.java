package com.friendship.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record QuotationLineItemRequest(
        @NotBlank(message = "Item name is required")
        @Size(min = 2, max = 200)
        String itemName,

        @Size(max = 2000)
        String description,

        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.01", message = "Quantity must be greater than 0")
        BigDecimal quantity,

        @DecimalMin(value = "0.00", message = "Unit price must be non-negative")
        BigDecimal unitPriceInput,

        @DecimalMin(value = "0.00", message = "Unit price must be non-negative")
        BigDecimal unitPrice,

        @Size(max = 80)
        String rateRef,

        @Size(max = 40)
        String taxCode,

        @Size(max = 40)
        String discountCode
) {
}
