package com.friendship.dto.response;

import com.friendship.enums.BlogPostStatus;
import java.time.Instant;
import java.util.List;

public record BlogPostDto(
        Long id,
        String slug,
        String title,
        String category,
        String publishedAt,
        String publishedLabel,
        Instant publishedTimestamp,
        String readTime,
        String authorRole,
        String summary,
        List<String> takeaways,
        List<BlogSectionDto> sections,
        BlogPostStatus status,
        Instant createdAt,
        Instant updatedAt
) {
    public record BlogSectionDto(
            String heading,
            List<String> paragraphs
    ) {
    }
}
