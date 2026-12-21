package com.friendship.service;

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
import com.friendship.entity.User;
import java.time.LocalDate;
import java.util.List;

public interface AttendanceMonitoringService {

    /**
     * Enforces strict 10:00 AM IST login cutoff for EMPLOYEE accounts and records
     * PRESENT or LATE attendance upon permitted authentication (or records a denied
     * attempt without issuing a JWT when denied).
     */
    void enforceEmployeeLoginPolicyAndRecordAttendance(User user, String ipAddress, String deviceInfo);

    AttendanceOverviewSummaryDto getAdminSummary(LocalDate date);

    List<AdminAttendanceMonitoringDto> getTodayAttendance(LocalDate date);

    List<LoginAttemptDto> getLoginAttempts(LocalDate date, String outcome, Long employeeId);

    List<LateLoginPermissionDto> getLateRequests(LocalDate date, String status, Long employeeId);

    List<AdminAttendanceMonitoringDto> getAttendanceHistory(
            Long employeeId, LocalDate fromDate, LocalDate toDate, String search);

    List<AttendanceAuditLogDto> getAuditLogs(Long employeeId);

    OfficeAttendancePolicyDto getPolicy();

    OfficeAttendancePolicyDto updatePolicy(OfficeAttendancePolicyUpdateRequest request, String ipAddress);

    LateLoginPermissionDto approveLateLogin(Long employeeId, LateLoginApprovalRequest request, String ipAddress);

    LateLoginPermissionDto rejectLateLogin(Long employeeId, LateLoginRejectionRequest request, String ipAddress);

    LateLoginPermissionDto revokePermission(Long permissionId, RevokeLatePermissionRequest request, String ipAddress);

    String exportAttendanceCsv(Long employeeId, LocalDate fromDate, LocalDate toDate, String search);
}
