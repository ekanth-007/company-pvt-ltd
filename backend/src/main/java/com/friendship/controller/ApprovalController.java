package com.friendship.controller;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ClientRequests.ApprovalCreateRequest;
import com.friendship.dto.response.ClientCommercialResponses.ClientApprovalDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.service.ClientPortalService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/approvals")
@RequiredArgsConstructor
@Tag(name = "Deliverable Approvals", description = "Staff creation and tracking of client deliverable sign-off requests")
public class ApprovalController {

    private final ClientPortalService clientPortalService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'projects:read')")
    @Operation(summary = "List deliverable approval requests across projects or organizations")
    public ResponseEntity<PagedResponse<ClientApprovalDto>> listApprovals(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Long organizationId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(clientPortalService.listApprovalsForStaff(
                projectId, organizationId, search, status, page, pageSize));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Create a client deliverable sign-off request and notify linked client contacts")
    public ResponseEntity<CrmDetailResponse<ClientApprovalDto>> createApprovalRequest(
            @Valid @RequestBody ApprovalCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(clientPortalService.createApprovalRequest(request, RequestUtils.resolveClientIp(httpRequest)));
    }
}
