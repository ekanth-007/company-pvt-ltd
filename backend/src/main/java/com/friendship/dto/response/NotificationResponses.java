package com.friendship.dto.response;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class NotificationResponses {

    private NotificationResponses() {
    }

    public record RelatedRecordDto(
            String entityType,
            String entityId,
            String path,
            String label
    ) {
    }

    public record NotificationDto(
            Long id,
            String title,
            String message,
            String category,
            String severity,
            String portalScope,
            boolean isRead,
            Instant createdAt,
            Instant readAt,
            String relatedPath,
            String relatedLabel,
            RelatedRecordDto relatedRecord,
            Map<String, Boolean> capabilities
    ) {
    }

    public record NotificationListResponse(
            List<NotificationDto> items,
            long unreadCount,
            List<String> categories,
            int page,
            int pageSize,
            long totalItems,
            int totalPages,
            Instant refreshedAt,
            Map<String, Boolean> capabilities
    ) {
    }

    public record UnreadCountResponse(long unreadCount) {
    }
}
