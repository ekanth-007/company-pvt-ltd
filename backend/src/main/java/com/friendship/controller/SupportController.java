package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.request.SupportRequests.StaffTicketMessageRequest;
import com.friendship.dto.request.SupportRequests.SupportTicketAssignRequest;
import com.friendship.dto.request.SupportRequests.SupportTicketMetaPatchRequest;
import com.friendship.dto.response.SupportResponses.SupportQueueListResponse;
import com.friendship.service.SupportDeskService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/support")
@RequiredArgsConstructor
@Tag(name = "Support Queue", description = "Staff support ticket queue with client-visible replies, internal notes, assignment, and lifecycle triage")
public class SupportController {

    private final SupportDeskService supportDeskService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'support:read')")
    @Operation(summary = "List support tickets with search, status, priority, summary counts, and staff directory")
    public ResponseEntity<SupportQueueListResponse> listTickets(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(supportDeskService.listStaffTickets(search, status, priority, page, pageSize));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'support:read')")
    @Operation(summary = "Get support ticket detail with separated clientMessages and internalNotes")
    public ResponseEntity<Map<String, Object>> getTicket(@PathVariable Long id) {
        return ResponseEntity.ok(supportDeskService.getStaffTicket(id));
    }

    @PostMapping("/{id}/messages")
    @PreAuthorize("hasAnyAuthority('*', 'support:write')")
    @Operation(summary = "Post a CLIENT_REPLY or INTERNAL_NOTE to a support ticket")
    public ResponseEntity<Map<String, Object>> postMessage(
            @PathVariable Long id,
            @Valid @RequestBody StaffTicketMessageRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(supportDeskService.postStaffMessage(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'support:write')")
    @Operation(summary = "Update support ticket status and priority")
    public ResponseEntity<Map<String, Object>> updateTicketMeta(
            @PathVariable Long id,
            @Valid @RequestBody SupportTicketMetaPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(supportDeskService.updateTicketMeta(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasAnyAuthority('*', 'support:write')")
    @Operation(summary = "Assign a support ticket to an internal staff member")
    public ResponseEntity<Map<String, Object>> assignTicket(
            @PathVariable Long id,
            @Valid @RequestBody SupportTicketAssignRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(supportDeskService.assignTicket(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin delete support ticket")
    public ResponseEntity<MessageResponse> deleteTicket(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        supportDeskService.deleteTicket(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Support ticket deleted."));
    }
}
