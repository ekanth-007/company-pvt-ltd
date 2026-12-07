package com.friendship.controller;

import com.friendship.dto.request.SettingsRequests.AdminProfileUpdateRequest;
import com.friendship.dto.response.AnalyticsResponses.AdminDashboardResponse;
import com.friendship.service.AnalyticsAndReportsService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin Dashboard & Profile", description = "Capability-scoped executive dashboard KPIs/trends and admin profile settings")
public class AdminDashboardController {

    private final AnalyticsAndReportsService analyticsService;
    private final SettingsAndProfileService settingsService;

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Get capability-filtered Admin Dashboard KPIs, trends, and recent audit activity")
    public ResponseEntity<AdminDashboardResponse> getAdminDashboard(
            @RequestParam(defaultValue = "30d") String dateRange
    ) {
        return ResponseEntity.ok(analyticsService.getAdminDashboard(dateRange));
    }

    @GetMapping("/profile")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Get authenticated admin user profile and notification preferences")
    public ResponseEntity<Map<String, Object>> getAdminProfile() {
        return ResponseEntity.ok(settingsService.getAdminProfile());
    }

    @PutMapping("/profile")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Update authenticated admin user profile and notification preferences")
    public ResponseEntity<Map<String, Object>> updateAdminProfile(
            @Valid @RequestBody AdminProfileUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(settingsService.updateAdminProfile(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }
}
