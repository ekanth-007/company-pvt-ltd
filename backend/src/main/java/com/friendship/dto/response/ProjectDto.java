package com.friendship.dto.response;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ProjectDto(
        Long id,
        String code,
        String name,
        Long clientId,
        Long organizationId,
        String clientName,
        String status,
        Long ownerId,
        String ownerName,
        LocalDate startDate,
        LocalDate targetEndDate,
        int progressPercent,
        String summary,
        String internalNotes,
        List<ProjectMemberDto> team,
        Instant createdAt,
        Instant updatedAt
) {
    public record ProjectMemberDto(
            Long id,
            Long userId,
            String name,
            String role
    ) {
    }
}
