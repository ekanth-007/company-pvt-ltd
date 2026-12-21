package com.friendship.controller;

import com.friendship.dto.request.AttendanceMonitoringRequests.LateLoginApprovalRequest;
import com.friendship.dto.request.AttendanceMonitoringRequests.LateLoginRejectionRequest;
import com.friendship.dto.request.AttendanceMonitoringRequests.OfficeAttendancePolicyUpdateRequest;
import com.friendship.dto.request.AttendanceMonitoringRequests.RevokeLatePermissionRequest;
import com.friendship.dto.response.AttendanceMonitoringResponses.AdminAttendanceMonitoringDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.AttendanceAuditLogDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.AttendanceOverviewSummaryDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.LateLoginPermissionDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.LoginAttemptDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.OfficeAttendancePolicyDto;
import com.friendship.service.AttendanceMonitoringService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/attendance")
@RequiredArgsConstructor
@Tag(name = "Admin Attendance & Login Monitoring", description = "Admin monitoring, strict login cutoff policy, and late login approval management")
public class AdminAttendanceController {

    private final AttendanceMonitoringService monitoringService;

    @GetMapping("/summary")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Get attendance and late-login monitoring KPI summary")
    public ResponseEntity<AttendanceOverviewSummaryDto> getSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(monitoringService.getAdminSummary(date));
    }

    @GetMapping("/today")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List employee attendance entries for today or a specified date")
    public ResponseEntity<List<AdminAttendanceMonitoringDto>> getTodayAttendance(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(monitoringService.getTodayAttendance(date));
    }

    @GetMapping("/login-attempts")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List employee login attempts including denied late-login attempts")
    public ResponseEntity<List<LoginAttemptDto>> getLoginAttempts(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String outcome,
            @RequestParam(required = false) Long employeeId
    ) {
        return ResponseEntity.ok(monitoringService.getLoginAttempts(date, outcome, employeeId));
    }

    @GetMapping("/late-requests")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List pending and historical late-login permissions")
    public ResponseEntity<List<LateLoginPermissionDto>> getLateRequests(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long employeeId
    ) {
        return ResponseEntity.ok(monitoringService.getLateRequests(date, status, employeeId));
    }

    @GetMapping("/employee/{employeeId}")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Get attendance history for a specific employee")
    public ResponseEntity<List<AdminAttendanceMonitoringDto>> getEmployeeAttendance(
            @PathVariable Long employeeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate
    ) {
        return ResponseEntity.ok(monitoringService.getAttendanceHistory(employeeId, fromDate, toDate, null));
    }

    @GetMapping("/history")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Query filtered attendance history across employees and date ranges")
    public ResponseEntity<List<AdminAttendanceMonitoringDto>> getHistory(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(monitoringService.getAttendanceHistory(employeeId, fromDate, toDate, search));
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List immutable attendance and late-login permission audit logs")
    public ResponseEntity<List<AttendanceAuditLogDto>> getAuditLogs(
            @RequestParam(required = false) Long employeeId
    ) {
        return ResponseEntity.ok(monitoringService.getAuditLogs(employeeId));
    }

    @GetMapping(value = "/export", produces = "text/csv")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Export filtered employee attendance history as CSV")
    public ResponseEntity<String> exportCsv(
            @RequestParam(required = false) Long employeeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(required = false) String search
    ) {
        String csv = monitoringService.exportAttendanceCsv(employeeId, fromDate, toDate, search);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"employee-attendance.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=utf-8"))
                .body(csv);
    }

    @GetMapping("/policy")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Get active office timing, working days, and holiday policy")
    public ResponseEntity<OfficeAttendancePolicyDto> getPolicy() {
        return ResponseEntity.ok(monitoringService.getPolicy());
    }

    @PutMapping("/policy")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'settings:write', 'users:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Update configurable working days, holidays, and timezone")
    public ResponseEntity<OfficeAttendancePolicyDto> updatePolicy(
            @Valid @RequestBody OfficeAttendancePolicyUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(monitoringService.updatePolicy(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/late-approval/{employeeId}")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Approve a late login request for an employee")
    public ResponseEntity<LateLoginPermissionDto> approveLateLogin(
            @PathVariable Long employeeId,
            @RequestBody(required = false) @Valid LateLoginApprovalRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(monitoringService.approveLateLogin(
                employeeId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/late-rejection/{employeeId}")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Reject a late login request for an employee")
    public ResponseEntity<LateLoginPermissionDto> rejectLateLogin(
            @PathVariable Long employeeId,
            @RequestBody(required = false) @Valid LateLoginRejectionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(monitoringService.rejectLateLogin(
                employeeId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/revoke-permission/{permissionId}")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:manage', 'users:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Revoke an existing late-login approval permission")
    public ResponseEntity<LateLoginPermissionDto> revokePermission(
            @PathVariable Long permissionId,
            @RequestBody(required = false) @Valid RevokeLatePermissionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(monitoringService.revokePermission(
                permissionId, request, RequestUtils.resolveClientIp(httpRequest)));
    }
}
