package com.friendship.dto.response;

import java.time.Instant;
import java.util.Map;

public record DocumentDto(
        Long id,
        Long projectId,
        String projectName,
        String projectCode,
        Long milestoneId,
        Long organizationId,
        String title,
        String fileName,
        String category,
        String visibilityScope,
        String version,
        String mimeType,
        Long fileSizeBytes,
        String fileSizeLabel,
        String downloadUrl,
        String uploadedBy,
        Instant uploadedAt,
        String description,
        String internalNotes,
        Map<String, Boolean> capabilities
) {
}
