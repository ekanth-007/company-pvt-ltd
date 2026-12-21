package com.friendship.modules.project.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ProjectWorklogRequest(
        @NotNull Long projectId,

        Long taskId,

        @NotNull LocalDate workDate,

        @DecimalMin(value = "0.25", message = "Hours must be at least 0.25")
        BigDecimal hours,

        @Size(max = 1000) String description
) {
}
