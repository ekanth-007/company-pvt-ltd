package com.friendship.dto.request;

import com.friendship.enums.ClientFeedbackStatus;
import com.friendship.enums.ClientFeedbackType;
import com.friendship.enums.ExpenseStatus;
import com.friendship.enums.LeaveStatus;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.ProjectRequestStatus;
import com.friendship.enums.VisibilityScope;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class CompanyWorkflowRequests {

    private CompanyWorkflowRequests() {
    }

    public record DepartmentUpsertRequest(
            @NotBlank(message = "Department name is required") @Size(max = 120) String name,
            @NotBlank(message = "Department code is required") @Size(max = 40) String code,
            Long headUserId,
            @Size(max = 2000) String description,
            Boolean active
    ) {
    }

    public record DesignationUpsertRequest(
            @NotBlank(message = "Designation name is required") @Size(max = 120) String name,
            Long departmentId,
            @Size(max = 60) String levelLabel,
            Boolean active
    ) {
    }

    public record TeamUpsertRequest(
            @NotBlank(message = "Team name is required") @Size(max = 120) String name,
            Long departmentId,
            Long leaderId,
            @Size(max = 2000) String description,
            Boolean active,
            List<TeamMemberInput> members,
            List<Long> memberUserIds
    ) {
    }

    public record TeamMemberInput(
            @NotNull Long userId,
            @Size(max = 60) String roleInTeam
    ) {
    }

    public record ProjectRequestCreateRequest(
            Long organizationId,
            @NotBlank(message = "Project title is required") @Size(min = 3, max = 200) String title,
            @NotBlank(message = "Project description is required") @Size(min = 10, max = 8000) String description,
            List<String> requiredServices,
            @DecimalMin(value = "0.0", message = "Budget amount cannot be negative") BigDecimal budgetAmount,
            @Size(max = 10) String currency,
            LocalDate expectedDeadline
    ) {
    }

    public record ProjectRequestDecisionRequest(
            @NotNull(message = "Decision is required") ProjectRequestStatus decision,
            @Size(max = 4000) String reviewNotes,
            Long ownerId,
            @DecimalMin(value = "0.0") BigDecimal budgetAmount,
            @Size(max = 10) String currency,
            LocalDate startDate,
            LocalDate targetEndDate,
            List<Long> memberUserIds,
            @Size(max = 4000) String summary
    ) {
    }

    public record ExpenseUpsertRequest(
            Long projectId,
            @NotBlank(message = "Expense category is required") @Size(max = 60) String category,
            @NotBlank(message = "Expense title is required") @Size(max = 200) String title,
            @NotNull(message = "Amount is required") @DecimalMin(value = "0.01") BigDecimal amount,
            @Size(max = 10) String currency,
            @NotNull(message = "Expense date is required") LocalDate expenseDate,
            ExpenseStatus status,
            @Size(max = 2000) String notes
    ) {
    }

    public record ExpenseStatusPatchRequest(
            @NotNull ExpenseStatus status,
            @Size(max = 2000) String notes
    ) {
    }

    public record LeaveDecisionRequest(
            @NotNull(message = "Leave decision is required") LeaveStatus status,
            @Size(max = 1000) String note
    ) {
    }

    public record ProjectCompleteRequest(
            @Size(max = 2000) String note
    ) {
    }

    public record ProjectPaymentReminderRequest(
            @Size(max = 2000) String note,
            Boolean issueInvoice,
            LocalDate dueDate
    ) {
    }

    public record ClientFeedbackCreateRequest(
            ClientFeedbackType feedbackType,
            @Min(1) @Max(5) Integer rating,
            @NotBlank(message = "Feedback comment is required") @Size(min = 3, max = 4000) String comment
    ) {
    }

    public record ClientFeedbackResolveRequest(
            ClientFeedbackStatus status,
            @Size(max = 4000) String resolutionNote,
            boolean createRevisionTask,
            @Size(max = 200) String revisionTaskTitle,
            @Size(max = 4000) String revisionTaskDescription,
            Long assigneeId,
            PriorityLevel priority,
            LocalDate dueDate
    ) {
    }

    public record ProjectMessageCreateRequest(
            @NotBlank(message = "Message body is required") @Size(min = 1, max = 4000) String body,
            Long attachmentDocumentId,
            VisibilityScope visibilityScope
    ) {
    }
}
