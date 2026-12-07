package com.friendship.dto.response;

import java.util.List;

public record TeamMemberDto(
        Long id,
        Long userId,
        String employeeCode,
        String name,
        String roleTitle,
        String designation,
        String department,
        String email,
        String phone,
        String location,
        String availabilityStatus,
        String reportingTo,
        List<String> skills,
        List<AssignedProjectSummary> assignedProjects,
        String bio
) {
    public record AssignedProjectSummary(
            Long id,
            String code,
            String name
    ) {
    }
}
