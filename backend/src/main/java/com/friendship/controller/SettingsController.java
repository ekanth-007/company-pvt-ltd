package com.friendship.controller;

import com.friendship.dto.request.SettingsRequests.CmsSettingsUpdateRequest;
import com.friendship.dto.request.SettingsRequests.NotificationSettingsUpdateRequest;
import com.friendship.dto.request.SettingsRequests.OrganizationSettingsUpdateRequest;
import com.friendship.service.SettingsAndProfileService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
@Tag(name = "Platform Settings", description = "Organization defaults, notification policies, and CMS configuration")
public class SettingsController {

    private final SettingsAndProfileService settingsService;

    @GetMapping("/organization")
    @PreAuthorize("hasAnyAuthority('*', 'settings:read')")
    @Operation(summary = "Get singleton organization settings")
    public ResponseEntity<Map<String, Object>> getOrganizationSettings() {
        return ResponseEntity.ok(settingsService.getOrganizationSettings());
    }

    @PutMapping("/organization")
    @PreAuthorize("hasAnyAuthority('*', 'settings:write')")
    @Operation(summary = "Update singleton organization settings")
    public ResponseEntity<Map<String, Object>> updateOrganizationSettings(
            @Valid @RequestBody OrganizationSettingsUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(settingsService.updateOrganizationSettings(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/notifications")
    @PreAuthorize("hasAnyAuthority('*', 'settings:read')")
    @Operation(summary = "Get platform notification settings")
    public ResponseEntity<Map<String, Object>> getNotificationSettings() {
        return ResponseEntity.ok(settingsService.getNotificationSettings());
    }

    @PutMapping("/notifications")
    @PreAuthorize("hasAnyAuthority('*', 'settings:write')")
    @Operation(summary = "Update platform notification settings")
    public ResponseEntity<Map<String, Object>> updateNotificationSettings(
            @Valid @RequestBody NotificationSettingsUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(settingsService.updateNotificationSettings(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/cms")
    @PreAuthorize("hasAnyAuthority('*', 'settings:read')")
    @Operation(summary = "Get CMS website settings and capability metadata")
    public ResponseEntity<Map<String, Object>> getCmsSettings() {
        return ResponseEntity.ok(settingsService.getCmsSettings());
    }

    @PutMapping("/cms")
    @PreAuthorize("hasAnyAuthority('*', 'settings:write')")
    @Operation(summary = "Update CMS website settings")
    public ResponseEntity<Map<String, Object>> updateCmsSettings(
            @Valid @RequestBody CmsSettingsUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(settingsService.updateCmsSettings(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }
}
