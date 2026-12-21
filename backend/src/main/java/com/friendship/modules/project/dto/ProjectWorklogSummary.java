package com.friendship.modules.project.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ProjectWorklogSummary(
        Long projectId,
        String projectName,
        LocalDate dateFrom,
        LocalDate dateTo,
        BigDecimal totalHours,
        int entryCount,
        List<UserWorklogSummary> byUser
) {
    public record UserWorklogSummary(
            Long userId,
            String userName,
            BigDecimal totalHours,
            int entryCount
    ) {
    }
}
