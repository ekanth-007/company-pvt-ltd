package com.friendship.controller;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.TeamMemberUpsertRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.TeamMemberDto;
import com.friendship.service.EmployeeWorkspaceService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/team")
@RequiredArgsConstructor
@Tag(name = "Team Directory", description = "Team profiles, department availability, and workload allocation")
public class TeamController {

    private final EmployeeWorkspaceService employeeWorkspaceService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'team:read')")
    @Operation(summary = "List team members with department, availability status, and search filters")
    public ResponseEntity<PagedResponse<TeamMemberDto>> listTeamMembers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.listTeamMembers(
                search, department, status, page, pageSize));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'team:read')")
    @Operation(summary = "Get a team member profile with active tasks and assigned projects")
    public ResponseEntity<CrmDetailResponse<TeamMemberDto>> getTeamMember(@PathVariable Long id) {
        return ResponseEntity.ok(employeeWorkspaceService.getTeamMember(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'users:write')")
    @Operation(summary = "Create or update an employee team profile for an existing user")
    public ResponseEntity<CrmDetailResponse<TeamMemberDto>> upsertTeamMember(
            @Valid @RequestBody TeamMemberUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.upsertTeamMember(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping
    @PreAuthorize("hasAnyAuthority('*', 'users:write')")
    @Operation(summary = "Update an employee team profile")
    public ResponseEntity<CrmDetailResponse<TeamMemberDto>> updateTeamMember(
            @Valid @RequestBody TeamMemberUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.upsertTeamMember(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }
}
