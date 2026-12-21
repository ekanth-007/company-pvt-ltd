package com.friendship.dto.response;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class EmployeeResponses {

    private EmployeeResponses() {
    }

    public record EmployeeDashboardResponse(
            EmployeeDashboardSummary summary,
            List<TaskDto> upcomingDueTasks,
            List<TaskDto> activeTasks,
            List<ProjectDto> assignedProjects
    ) {
    }

    public record EmployeeDashboardSummary(
            long activeProjectsCount,
            long openTasksCount,
            long overdueTasksCount,
            long dueSoonCount,
            long unreadNotificationsCount
    ) {
    }

    public record EmployeeProjectDetailResponse(
            ProjectDto item,
            List<MilestoneDto> milestones,
            List<TaskDto> tasks,
            List<DocumentDto> documents
    ) {
    }

    public record AttendanceItemDto(
            Long id,
            LocalDate date,
            Instant checkInAt,
            Instant checkOutAt,
            String status,
            Long workingMinutes,
            String workingDurationLabel
    ) {
    }

    public record EmployeeAttendanceResponse(
            boolean policyConfirmed,
            String policyMessage,
            List<AttendanceItemDto> items,
            Map<String, Object> summary,
            Map<String, Boolean> capabilities
    ) {
    }

    public record LeaveItemDto(
            Long id,
            String leaveType,
            LocalDate startDate,
            LocalDate endDate,
            String reason,
            String status,
            Instant submittedAt,
            Instant reviewedAt
    ) {
    }

    public record EmployeeLeaveResponse(
            boolean policyConfirmed,
            String policyMessage,
            List<Map<String, String>> leaveTypes,
            List<Map<String, Object>> balances,
            List<LeaveItemDto> items,
            Map<String, Boolean> capabilities
    ) {
    }

    public record EmployeeProfileDto(
            Long id,
            String employeeCode,
            String name,
            String email,
            String role,
            String roleTitle,
            String department,
            String reportingTo,
            String phone,
            String location,
            String bio,
            Map<String, Boolean> preferences
    ) {
    }
}
