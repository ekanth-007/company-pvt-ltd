package com.friendship.controller;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectRequestDecisionRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectRequestDto;
import com.friendship.service.ProjectRequestService;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/project-requests")
@RequiredArgsConstructor
@Tag(name = "Project Requests (Admin)", description = "Review, approve into active projects, or reject client project requests")
public class ProjectRequestController {

    private final ProjectRequestService projectRequestService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'project_requests:read', 'projects:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "List client project requests with status, search, and organization filters")
    public ResponseEntity<PagedResponse<ProjectRequestDto>> listRequests(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long organizationId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(projectRequestService.listAdminRequests(status, search, organizationId, page, pageSize));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'project_requests:read', 'projects:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Get a client project request with linked reference documents")
    public ResponseEntity<ProjectRequestDto> getRequest(@PathVariable Long id) {
        return ResponseEntity.ok(projectRequestService.getAdminRequest(id));
    }

    @PostMapping("/{id}/decision")
    @PreAuthorize("hasAnyAuthority('*', 'project_requests:write', 'projects:write') and hasAnyAuthority('*', 'admin:access')")
    @Operation(summary = "Approve (and create Project + assign PM) or reject a client project request")
    public ResponseEntity<ProjectRequestDto> decideRequest(
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequestDecisionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(projectRequestService.decideAdminRequest(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }
}
