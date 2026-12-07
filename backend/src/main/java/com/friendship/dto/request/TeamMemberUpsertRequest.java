package com.friendship.dto.request;

import com.friendship.enums.AvailabilityStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record TeamMemberUpsertRequest(
        @NotNull(message = "User ID is required")
        Long userId,

        @Size(max = 40) String employeeCode,

        @NotBlank(message = "Designation is required")
        @Size(max = 120)
        String designation,

        @NotBlank(message = "Department is required")
        @Size(max = 100)
        String department,

        @Size(max = 120) String location,
        @Size(max = 40) String workPhone,
        AvailabilityStatus availabilityStatus,
        Long managerId,
        List<String> skills,
        @Size(max = 2000) String bio
) {
}
