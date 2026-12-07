package com.friendship.service;

import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.NotificationResponses.NotificationDto;
import com.friendship.dto.response.NotificationResponses.NotificationListResponse;
import com.friendship.dto.response.NotificationResponses.UnreadCountResponse;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.enums.RoleCode;
import java.util.Map;
import java.util.Set;

public interface NotificationService {

    NotificationListResponse listMyNotifications(
            PortalScope scope,
            Boolean unreadOnly,
            String category,
            Integer page,
            Integer pageSize
    );

    UnreadCountResponse getMyUnreadCount(PortalScope scope);

    CrmDetailResponse<NotificationDto> markRead(Long id, PortalScope requiredScope);

    Map<String, Object> markAllRead(PortalScope scope);

    void notifyUser(
            User recipient,
            PortalScope scope,
            String title,
            String message,
            String category,
            NotificationSeverity severity,
            String entityType,
            Long entityId,
            String relatedPath,
            String relatedLabel
    );

    void notifyOrganizationClients(
            Long organizationId,
            String title,
            String message,
            String category,
            NotificationSeverity severity,
            String entityType,
            Long entityId,
            String relatedPath,
            String relatedLabel
    );

    void notifyRoles(
            Set<RoleCode> roleCodes,
            PortalScope scope,
            String title,
            String message,
            String category,
            NotificationSeverity severity,
            String entityType,
            Long entityId,
            String relatedPath,
            String relatedLabel,
            Long excludeUserId
    );
}
