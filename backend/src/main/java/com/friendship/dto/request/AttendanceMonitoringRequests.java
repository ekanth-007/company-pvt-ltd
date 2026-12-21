package com.friendship.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class AttendanceMonitoringRequests {

    private AttendanceMonitoringRequests() {
    }

    public record LateLoginApprovalRequest(
            LocalDate attendanceDate,
            @Size(max = 500, message = "Approval reason must be 500 characters or fewer.")
            String reason,
            Instant expiresAt
    ) {
    }

    public record LateLoginRejectionRequest(
            LocalDate attendanceDate,
            @Size(max = 500, message = "Rejection reason must be 500 characters or fewer.")
            String reason
    ) {
    }

    public record RevokeLatePermissionRequest(
            @Size(max = 500, message = "Revocation reason must be 500 characters or fewer.")
            String reason
    ) {
    }

    public record OfficeAttendancePolicyUpdateRequest(
            @NotBlank(message = "Timezone is required.")
            String timezone,
            @NotEmpty(message = "Select at least one working day.")
            List<@NotBlank String> workingDays,
            List<@NotBlank String> holidays
    ) {
    }
}
