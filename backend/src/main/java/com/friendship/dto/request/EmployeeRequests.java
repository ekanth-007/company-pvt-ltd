package com.friendship.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public final class EmployeeRequests {

    private EmployeeRequests() {
    }

    public record AttendanceActionRequest(
            @NotBlank(message = "Action is required (CHECK_IN or CHECK_OUT)")
            String action
    ) {
    }

    public record LeaveCreateRequest(
            @NotBlank(message = "Leave type is required")
            @Size(max = 40)
            String leaveType,

            @NotNull(message = "Start date is required")
            LocalDate startDate,

            @NotNull(message = "End date is required")
            LocalDate endDate,

            @NotBlank(message = "Reason is required")
            @Size(min = 5, max = 500)
            String reason
    ) {
    }

    public record EmployeeProfileUpdateRequest(
            @Size(max = 40) String phone,
            @Size(max = 120) String location,
            @Size(max = 500) String bio,
            Boolean notifyTaskAssignments,
            Boolean notifyDueDateReminders,
            Boolean notifyProjectUpdates,
            Boolean notifyDailyDigest
    ) {
    }
}
