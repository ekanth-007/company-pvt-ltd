package com.friendship.modules.project.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.modules.project.dto.ProjectWorklogRequest;
import com.friendship.modules.project.dto.ProjectWorklogResponse;
import com.friendship.modules.project.dto.ProjectWorklogSummary;
import com.friendship.modules.project.service.ProjectWorklogService;
import com.friendship.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/pm/worklogs")
@RequiredArgsConstructor
@Tag(name = "Project Manager - Worklogs", description = "Project time tracking / worklog entries for project managers and delivery staff")
public class ProjectWorklogController {

    private final ProjectWorklogService worklogService;

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'projects:write', 'projects:read', 'admin:access')")
    @Operation(summary = "Log time spent on a project (staff log their own time)")
    public ResponseEntity<ProjectWorklogResponse> createWorklog(
            @Valid @RequestBody ProjectWorklogRequest request,
            HttpServletRequest httpRequest
    ) {
        Long actorId = SecurityUtils.requireCurrentUser().getId();
        var created = worklogService.createWorklog(request, actorId);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'projects:write', 'projects:read', 'admin:access')")
    @Operation(summary = "List worklogs with project, user, and date filters")
    public ResponseEntity<PagedResponse<ProjectWorklogResponse>> listWorklogs(
            @RequestParam(required = false) @Positive(message = "projectId must be a positive number.") Long projectId,
            @RequestParam(required = false) @Positive(message = "userId must be a positive number.") Long userId,
            @RequestParam(required = false) LocalDate dateFrom,
            @RequestParam(required = false) LocalDate dateTo,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @PageableDefault Pageable pageable
    ) {
        Long actorId = SecurityUtils.requireCurrentUser().getId();
        boolean isManagerOrAdmin = SecurityUtils.hasAuthority("*")
                || SecurityUtils.hasAuthority("projects:write")
                || SecurityUtils.hasAuthority("admin:access");
        var result = worklogService.listWorklogs(
                projectId, userId, dateFrom, dateTo, page, pageSize, actorId, isManagerOrAdmin
        );
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write', 'projects:read', 'admin:access')")
    @Operation(summary = "Get a single worklog by id")
    public ResponseEntity<ProjectWorklogResponse> getWorklog(
            @PathVariable @Positive(message = "id must be a positive number.") Long id
    ) {
        Long actorId = SecurityUtils.requireCurrentUser().getId();
        var worklog = worklogService.getWorklog(id, actorId);
        return ResponseEntity.ok(worklog);
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write', 'projects:read', 'admin:access')")
    @Operation(summary = "Get aggregated worklog hours summary for a project over a date range")
    public ResponseEntity<ProjectWorklogSummary> getSummary(
            @RequestParam @Positive(message = "projectId must be a positive number.") Long projectId,
            @RequestParam(required = false) LocalDate dateFrom,
            @RequestParam(required = false) LocalDate dateTo
    ) {
        var summary = worklogService.getSummary(projectId, dateFrom, dateTo);
        return ResponseEntity.ok(summary);
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write', 'admin:access')")
    @Operation(summary = "Approve a worklog (project manager or admin only)")
    public ResponseEntity<ProjectWorklogResponse> approveWorklog(
            @PathVariable @Positive(message = "id must be a positive number.") Long id
    ) {
        Long actorId = SecurityUtils.requireCurrentUser().getId();
        var approved = worklogService.approveWorklog(id, actorId);
        return ResponseEntity.ok(approved);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write', 'admin:access')")
    @Operation(summary = "Delete a worklog (owner may delete LOGGED entries; managers may delete any)")
    public ResponseEntity<MessageResponse> deleteWorklog(
            @PathVariable @Positive(message = "id must be a positive number.") Long id
    ) {
        Long actorId = SecurityUtils.requireCurrentUser().getId();
        worklogService.deleteWorklog(id, actorId);
        return ResponseEntity.ok(new MessageResponse("Worklog deleted."));
    }
}
