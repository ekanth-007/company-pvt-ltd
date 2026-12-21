package com.friendship.dto.request;

import com.friendship.enums.BlogPostStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record BlogPostRequest(
        @NotBlank(message = "Blog title is required.")
        @Size(min = 4, max = 220, message = "Blog title must be between 4 and 220 characters.")
        String title,

        @Size(max = 180, message = "Slug must be 180 characters or fewer.")
        String slug,

        @NotBlank(message = "Category is required.")
        @Size(min = 2, max = 80, message = "Category must be between 2 and 80 characters.")
        String category,

        @Size(max = 80, message = "Published label must be 80 characters or fewer.")
        String publishedLabel,

        @Size(max = 40, message = "Read time must be 40 characters or fewer.")
        String readTime,

        @Size(max = 120, message = "Author or practice name must be 120 characters or fewer.")
        String authorRole,

        @NotBlank(message = "Summary is required.")
        @Size(min = 15, max = 1000, message = "Summary must be between 15 and 1000 characters.")
        String summary,

        List<@NotBlank(message = "Takeaway entries cannot be blank.") @Size(max = 500) String> takeaways,

        @NotEmpty(message = "Provide at least one article section.")
        @Valid
        List<BlogSectionRequest> sections,

        BlogPostStatus status
) {
    public record BlogSectionRequest(
            @NotBlank(message = "Section heading is required.")
            @Size(min = 2, max = 200, message = "Section heading must be between 2 and 200 characters.")
            String heading,

            @NotEmpty(message = "Each section requires at least one paragraph.")
            List<@NotBlank(message = "Paragraph cannot be blank.") @Size(max = 5000) String> paragraphs
    ) {
    }

    public record BlogStatusUpdateRequest(
            @NotNull(message = "Status is required.")
            BlogPostStatus status
    ) {
    }
}
