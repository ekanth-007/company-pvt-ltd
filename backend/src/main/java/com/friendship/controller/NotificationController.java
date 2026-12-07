package com.friendship.controller;

import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.NotificationResponses.NotificationDto;
import com.friendship.dto.response.NotificationResponses.NotificationListResponse;
import com.friendship.dto.response.NotificationResponses.UnreadCountResponse;
import com.friendship.enums.PortalScope;
import com.friendship.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "Portal-scoped and user-isolated system notifications and unread counters")
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List notifications for the authenticated user")
    public ResponseEntity<NotificationListResponse> listNotifications(
            @RequestParam(required = false) PortalScope scope,
            @RequestParam(required = false) Boolean unreadOnly,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(notificationService.listMyNotifications(
                scope, unreadOnly, category, page, pageSize));
    }

    @GetMapping("/unread-count")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get unread notification count for the authenticated user")
    public ResponseEntity<UnreadCountResponse> unreadCount(@RequestParam(required = false) PortalScope scope) {
        return ResponseEntity.ok(notificationService.getMyUnreadCount(scope));
    }

    @PatchMapping("/{id}/read")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Mark a notification belonging to the authenticated user as read")
    public ResponseEntity<CrmDetailResponse<NotificationDto>> markRead(@PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markRead(id, null));
    }

    @PostMapping("/mark-all-read")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Mark all notifications belonging to the authenticated user as read")
    public ResponseEntity<Map<String, Object>> markAllRead(@RequestParam(required = false) PortalScope scope) {
        return ResponseEntity.ok(notificationService.markAllRead(scope));
    }
}
