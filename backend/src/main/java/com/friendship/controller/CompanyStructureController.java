package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.request.CompanyWorkflowRequests.DepartmentUpsertRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.DesignationUpsertRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.LeaveDecisionRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.TeamUpsertRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.AdminAttendanceDto;
import com.friendship.dto.response.CompanyWorkflowResponses.AdminLeaveDto;
import com.friendship.dto.response.CompanyWorkflowResponses.DepartmentDto;
import com.friendship.dto.response.CompanyWorkflowResponses.DesignationDto;
import com.friendship.dto.response.CompanyWorkflowResponses.TeamDto;
import com.friendship.service.CompanyStructureService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Company Structure & Operations", description = "Departments, designations, teams, workload tracking, leave review, and attendance")
public class CompanyStructureController {

    private final CompanyStructureService companyStructureService;

    @GetMapping("/departments")
    @PreAuthorize("hasAnyAuthority('*', 'departments:read', 'team:read')")
    @Operation(summary = "List company departments")
    public ResponseEntity<List<DepartmentDto>> listDepartments() {
        return ResponseEntity.ok(companyStructureService.listDepartments());
    }

    @PostMapping("/departments")
    @PreAuthorize("hasAnyAuthority('*', 'departments:write', 'settings:write')")
    @Operation(summary = "Create a company department")
    public ResponseEntity<DepartmentDto> createDepartment(
            @Valid @RequestBody DepartmentUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(companyStructureService.createDepartment(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/departments/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'departments:write', 'settings:write')")
    @Operation(summary = "Update a company department")
    public ResponseEntity<DepartmentDto> updateDepartment(
            @PathVariable Long id,
            @Valid @RequestBody DepartmentUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(companyStructureService.updateDepartment(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/departments/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'departments:write', 'settings:write')")
    @Operation(summary = "Deactivate a company department")
    public ResponseEntity<MessageResponse> deleteDepartment(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        companyStructureService.deleteDepartment(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Department deactivated."));
    }

    @GetMapping("/designations")
    @PreAuthorize("hasAnyAuthority('*', 'departments:read', 'team:read')")
    @Operation(summary = "List company designations optionally filtered by department")
    public ResponseEntity<List<DesignationDto>> listDesignations(
            @RequestParam(required = false) Long departmentId
    ) {
        return ResponseEntity.ok(companyStructureService.listDesignations(departmentId));
    }

    @PostMapping("/designations")
    @PreAuthorize("hasAnyAuthority('*', 'departments:write', 'settings:write')")
    @Operation(summary = "Create a designation")
    public ResponseEntity<DesignationDto> createDesignation(
            @Valid @RequestBody DesignationUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(companyStructureService.createDesignation(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/designations/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'departments:write', 'settings:write')")
    @Operation(summary = "Update a designation")
    public ResponseEntity<DesignationDto> updateDesignation(
            @PathVariable Long id,
            @Valid @RequestBody DesignationUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(companyStructureService.updateDesignation(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/designations/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'departments:write', 'settings:write')")
    @Operation(summary = "Deactivate a designation")
    public ResponseEntity<MessageResponse> deleteDesignation(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        companyStructureService.deleteDesignation(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Designation deactivated."));
    }

    @GetMapping("/teams")
    @PreAuthorize("hasAnyAuthority('*', 'teams:read', 'team:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List company teams and member workloads")
    public ResponseEntity<List<TeamDto>> listTeams() {
        return ResponseEntity.ok(companyStructureService.listTeams());
    }

    @GetMapping("/teams/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'teams:read', 'team:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Get a team with member workloads")
    public ResponseEntity<TeamDto> getTeam(@PathVariable Long id) {
        return ResponseEntity.ok(companyStructureService.getTeam(id));
    }

    @PostMapping("/teams")
    @PreAuthorize("hasAnyAuthority('*', 'teams:write', 'users:write')")
    @Operation(summary = "Create a team and assign members")
    public ResponseEntity<TeamDto> createTeam(
            @Valid @RequestBody TeamUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(companyStructureService.createTeam(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/teams/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'teams:write', 'users:write')")
    @Operation(summary = "Update a team and reassign members")
    public ResponseEntity<TeamDto> updateTeam(
            @PathVariable Long id,
            @Valid @RequestBody TeamUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(companyStructureService.updateTeam(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/teams/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'teams:write', 'users:write')")
    @Operation(summary = "Deactivate a team")
    public ResponseEntity<MessageResponse> deleteTeam(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        companyStructureService.deleteTeam(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Team deactivated."));
    }

    @GetMapping("/leave")
    @PreAuthorize("hasAnyAuthority('*', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List employee leave requests for admin review")
    public ResponseEntity<List<AdminLeaveDto>> listLeaveRequests(
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(companyStructureService.listLeaveRequests(status));
    }

    @PatchMapping("/leave/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'users:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Approve or reject an employee leave request")
    public ResponseEntity<AdminLeaveDto> reviewLeaveRequest(
            @PathVariable Long id,
            @Valid @RequestBody LeaveDecisionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(companyStructureService.reviewLeaveRequest(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/attendance")
    @PreAuthorize("hasAnyAuthority('*', 'users:read') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List recent company attendance records")
    public ResponseEntity<List<AdminAttendanceDto>> listAttendance() {
        return ResponseEntity.ok(companyStructureService.listRecentAttendance());
    }
}
