package com.friendship.modules.project.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record ProjectWorklogResponse(
        Long id,
        Long projectId,
        String projectName,
        Long taskId,
        String taskTitle,
        Long userId,
        String userName,
        LocalDate workDate,
        BigDecimal hours,
        String description,
        String status,
        Instant createdAt,
        Instant updatedAt
) {
}
