package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.MilestoneUpsertRequest;
import com.friendship.dto.request.ProjectUpsertRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.MilestoneDto;
import com.friendship.dto.response.ProjectActivityDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.VisibilityPartitionedResponse;
import com.friendship.service.ProjectDeliveryService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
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
@RequestMapping("/api/projects")
@RequiredArgsConstructor
@Tag(name = "Projects & Milestones", description = "Project delivery tracking, team assignments, milestones, activity feeds, and project documents")
public class ProjectController {

    private final ProjectDeliveryService projectService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'projects:read')")
    @Operation(summary = "List projects with search, status, client filter, sorting, and pagination")
    public ResponseEntity<PagedResponse<ProjectDto>> listProjects(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String client,
            @RequestParam(required = false) Long clientId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(projectService.listProjects(
                search, status, client, clientId, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'projects:read')")
    @Operation(summary = "Get project detail with team members, milestones, documents, tasks, and activity feed")
    public ResponseEntity<CrmDetailResponse<ProjectDto>> getProject(@PathVariable Long id) {
        return ResponseEntity.ok(projectService.getProject(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Create a new project with team member assignments")
    public ResponseEntity<CrmDetailResponse<ProjectDto>> createProject(
            @Valid @RequestBody ProjectUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectService.createProject(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Update an existing project")
    public ResponseEntity<CrmDetailResponse<ProjectDto>> updateProject(
            @PathVariable Long id,
            @Valid @RequestBody ProjectUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(projectService.updateProject(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Partially update an existing project")
    public ResponseEntity<CrmDetailResponse<ProjectDto>> patchProject(
            @PathVariable Long id,
            @Valid @RequestBody ProjectUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(projectService.updateProject(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/{id}/milestones")
    @PreAuthorize("hasAnyAuthority('*', 'projects:read')")
    @Operation(summary = "List visibility-partitioned milestones for a project")
    public ResponseEntity<VisibilityPartitionedResponse<MilestoneDto>> listProjectMilestones(@PathVariable Long id) {
        return ResponseEntity.ok(projectService.listProjectMilestones(id));
    }

    @PostMapping("/{id}/milestones")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Create a milestone under a project and recompute project progress")
    public ResponseEntity<CrmDetailResponse<MilestoneDto>> createMilestone(
            @PathVariable Long id,
            @Valid @RequestBody MilestoneUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectService.createMilestone(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}/milestones/{milestoneId}")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Update a project milestone and recompute project progress")
    public ResponseEntity<CrmDetailResponse<MilestoneDto>> updateMilestone(
            @PathVariable Long id,
            @PathVariable Long milestoneId,
            @Valid @RequestBody MilestoneUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(projectService.updateMilestone(
                id, milestoneId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}/milestones/{milestoneId}")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Patch a project milestone and recompute project progress")
    public ResponseEntity<CrmDetailResponse<MilestoneDto>> patchMilestone(
            @PathVariable Long id,
            @PathVariable Long milestoneId,
            @Valid @RequestBody MilestoneUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(projectService.updateMilestone(
                id, milestoneId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/{id}/activity")
    @PreAuthorize("hasAnyAuthority('*', 'projects:read')")
    @Operation(summary = "List visibility-partitioned project timeline activities")
    public ResponseEntity<VisibilityPartitionedResponse<ProjectActivityDto>> listProjectActivity(
            @PathVariable Long id,
            @RequestParam(required = false) String visibilityScope,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(projectService.listProjectActivity(id, visibilityScope, page, pageSize));
    }

    @GetMapping("/{id}/documents")
    @PreAuthorize("hasAnyAuthority('*', 'projects:read', 'documents:read')")
    @Operation(summary = "List visibility-partitioned documents belonging to a project")
    public ResponseEntity<VisibilityPartitionedResponse<DocumentDto>> listProjectDocuments(
            @PathVariable Long id,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String visibilityScope,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(projectService.listDocuments(id, search, visibilityScope, category, page, pageSize));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete project")
    public ResponseEntity<MessageResponse> deleteProject(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        projectService.deleteProject(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Project deleted."));
    }
}
