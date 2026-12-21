package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class CompanyWorkflowResponses {

    private CompanyWorkflowResponses() {
    }

    public record DepartmentDto(
            Long id,
            String name,
            String code,
            Long headUserId,
            String headUserName,
            String description,
            boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record DesignationDto(
            Long id,
            String name,
            Long departmentId,
            String departmentName,
            String levelLabel,
            boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record TeamMemberEntryDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String jobTitle,
            String roleInTeam,
            long activeTaskCount
    ) {
    }

    public record TeamDto(
            Long id,
            String name,
            Long departmentId,
            String departmentName,
            Long leaderId,
            String leaderName,
            String description,
            boolean active,
            long activeTaskCount,
            List<TeamMemberEntryDto> members,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record ProjectStatusHistoryDto(
            Long id,
            Long projectId,
            String fromStatus,
            String toStatus,
            Long changedById,
            String changedByName,
            String note,
            Instant changedAt
    ) {
    }

    public record ProjectRequestDto(
            Long id,
            String requestCode,
            Long organizationId,
            String organizationName,
            Long requestedById,
            String requestedByName,
            String title,
            String description,
            List<String> requiredServices,
            BigDecimal budgetAmount,
            String currency,
            LocalDate expectedDeadline,
            String status,
            String reviewNotes,
            Long reviewedById,
            String reviewedByName,
            Instant reviewedAt,
            Long createdProjectId,
            String createdProjectCode,
            List<DocumentDto> referenceDocuments,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record ExpenseDto(
            Long id,
            String expenseCode,
            Long projectId,
            String projectName,
            String category,
            String title,
            BigDecimal amount,
            String currency,
            LocalDate expenseDate,
            Long recordedById,
            String recordedByName,
            String status,
            String notes,
            Instant createdAt,
            Instant updatedAt
    ) {
    }

    public record AdminLeaveDto(
            Long id,
            Long userId,
            String employeeName,
            String employeeEmail,
            String department,
            String leaveType,
            LocalDate startDate,
            LocalDate endDate,
            String reason,
            String status,
            String reviewedByName,
            Instant reviewedAt,
            Instant createdAt
    ) {
    }

    public record AdminAttendanceDto(
            Long id,
            Long userId,
            String employeeName,
            String employeeEmail,
            String department,
            LocalDate workDate,
            Instant checkInAt,
            Instant checkOutAt,
            String status
    ) {
    }

    public record ClientFeedbackDto(
            Long id,
            Long projectId,
            String projectName,
            Long organizationId,
            String submittedByName,
            Integer rating,
            String feedbackType,
            String comment,
            String status,
            String handledByName,
            Instant handledAt,
            String resolutionNote,
            Instant createdAt
    ) {
    }

    public record ProjectMessageDto(
            Long id,
            Long projectId,
            Long senderId,
            String senderName,
            String senderRole,
            String body,
            Long attachmentDocumentId,
            String attachmentFileName,
            String attachmentDownloadUrl,
            String visibilityScope,
            Instant createdAt
    ) {
    }
}
