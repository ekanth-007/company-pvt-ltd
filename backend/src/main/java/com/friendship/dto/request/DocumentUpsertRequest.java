package com.friendship.dto.request;

import com.friendship.enums.VisibilityScope;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record DocumentUpsertRequest(
        Long projectId,
        Long milestoneId,
        Long organizationId,

        @NotBlank(message = "Document title is required")
        @Size(min = 2, max = 200)
        String title,

        @NotBlank(message = "File name is required")
        @Size(max = 255)
        String fileName,

        @Size(max = 500) String storageKey,
        @Size(max = 60) String category,
        @Size(max = 30) String version,
        @Size(max = 120) String mimeType,
        Long fileSizeBytes,
        @Size(max = 40) String fileSizeLabel,
        VisibilityScope visibilityScope,
        @Size(max = 2000) String description,
        @Size(max = 2000) String internalNotes
) {
    public record VisibilityPatchRequest(@NotNull(message = "Visibility scope is required") VisibilityScope visibilityScope) {
    }
}
