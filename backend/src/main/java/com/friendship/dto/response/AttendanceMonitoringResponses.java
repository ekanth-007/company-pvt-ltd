package com.friendship.dto.response;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class AttendanceMonitoringResponses {

    private AttendanceMonitoringResponses() {
    }

    public record OfficeAttendancePolicyDto(
            String officeStartTime,
            String strictCutoffTime,
            String lateStartsTime,
            String officeEndTime,
            String timezone,
            List<String> workingDays,
            List<String> holidays,
            Instant updatedAt
    ) {
    }

    public record AttendanceOverviewSummaryDto(
            LocalDate attendanceDate,
            String timezone,
            String serverTime,
            boolean workingDay,
            boolean holiday,
            long totalEmployees,
            long presentToday,
            long lateToday,
            long absentToday,
            long pendingLateRequests,
            long deniedLoginAttempts
    ) {
    }

    public record AdminAttendanceMonitoringDto(
            Long id,
            Long employeeId,
            String employeeCode,
            String employeeName,
            String email,
            String department,
            LocalDate workDate,
            Instant checkInAt,
            Instant checkOutAt,
            String status,
            Long workingMinutes,
            String workingDurationLabel,
            Long latePermissionId,
            String checkInIp
    ) {
    }

    public record LoginAttemptDto(
            Long id,
            Long employeeId,
            String employeeCode,
            String employeeName,
            String email,
            Instant attemptedAt,
            LocalDate attendanceDate,
            String outcome,
            String rejectionReason,
            Long latePermissionId,
            String ipAddress,
            String deviceInfo
    ) {
    }

    public record LateLoginPermissionDto(
            Long id,
            Long employeeId,
            String employeeCode,
            String employeeName,
            String email,
            String department,
            LocalDate attendanceDate,
            String approvalStatus,
            Instant requestedLoginAt,
            Long approvedByAdminId,
            String approvedByAdminName,
            String approvalReason,
            Instant approvedAt,
            Instant expiresAt,
            Instant revokedAt,
            Long revokedByAdminId,
            String revokedByAdminName,
            String revokedReason,
            Instant usedAt,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record AttendanceAuditLogDto(
            Long id,
            Long employeeId,
            String employeeName,
            String actorName,
            String action,
            String detailsJson,
            String ipAddress,
            Instant createdAt
    ) {
    }
}
