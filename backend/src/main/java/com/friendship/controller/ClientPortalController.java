package com.friendship.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BillingRequests.ClientPaymentSubmissionRequest;
import com.friendship.dto.request.ClientRequests.ApprovalDecisionRequest;
import com.friendship.dto.request.ClientRequests.ClientProfileUpdateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ClientFeedbackCreateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectCompleteRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectMessageCreateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectRequestCreateRequest;
import com.friendship.dto.request.SupportRequests.ClientTicketCreateRequest;
import com.friendship.dto.request.SupportRequests.ClientTicketReplyRequest;
import com.friendship.dto.response.ClientCommercialResponses.ClientApprovalDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientContractViewDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientPaymentRecordDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientQuotationViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientDashboardResponse;
import com.friendship.dto.response.ClientPortalResponses.ClientDocumentViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientProfileDto;
import com.friendship.dto.response.ClientPortalResponses.ClientProjectDetailResponse;
import com.friendship.dto.response.ClientPortalResponses.ClientProjectSummaryDto;
import com.friendship.dto.response.CompanyWorkflowResponses.ClientFeedbackDto;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectMessageDto;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectRequestDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.NotificationResponses.NotificationDto;
import com.friendship.dto.response.NotificationResponses.NotificationListResponse;
import com.friendship.dto.response.NotificationResponses.UnreadCountResponse;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.SupportResponses.ClientSupportTicketDto;
import com.friendship.enums.PortalScope;
import com.friendship.modules.payments.service.PaymentGatewayContext;
import com.friendship.modules.payments.service.PaymentIdempotencyService;
import com.friendship.security.CustomUserDetails;
import com.friendship.security.SecurityUtils;
import com.friendship.service.ClientManagementService.ContractDownload;
import com.friendship.service.ClientPortalService;
import com.friendship.service.NotificationService;
import com.friendship.service.ProjectCollaborationService;
import com.friendship.service.ProjectDeliveryService.DocumentDownload;
import com.friendship.service.ProjectRequestService;
import com.friendship.service.SupportDeskService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/client")
@RequiredArgsConstructor
@Tag(name = "Client Portal", description = "Organization-isolated client dashboard, visible projects, shared deliverables, approvals, commercial views, support tickets, notifications, and profile")
public class ClientPortalController {

    private final ClientPortalService clientPortalService;
    private final SupportDeskService supportDeskService;
    private final PaymentIdempotencyService idempotencyService;
    private final NotificationService notificationService;
    private final ProjectRequestService projectRequestService;
    private final ProjectCollaborationService collaborationService;

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "Get client portal overview with client-visible milestones, deliverables, and unread notifications")
    public ResponseEntity<ClientDashboardResponse> getDashboard(
            @RequestParam(required = false) Long organizationId,
            @RequestParam(required = false) Long projectId
    ) {
        return ResponseEntity.ok(clientPortalService.getDashboard(organizationId, projectId));
    }

    @GetMapping("/projects")
    @PreAuthorize("hasAnyAuthority('*', 'client.projects:read', 'client:access')")
    @Operation(summary = "List organization-scoped client projects")
    public ResponseEntity<PagedResponse<ClientProjectSummaryDto>> listProjects(
            @RequestParam(required = false) Long organizationId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "5") Integer pageSize
    ) {
        return ResponseEntity.ok(clientPortalService.listProjects(organizationId, search, status, page, pageSize));
    }

    @GetMapping("/projects/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'client.projects:read', 'client:access')")
    @Operation(summary = "Get client project detail with strictly CLIENT_VISIBLE milestones and deliverables")
    public ResponseEntity<ClientProjectDetailResponse> getProject(@PathVariable Long id) {
        return ResponseEntity.ok(clientPortalService.getProject(id));
    }

    @GetMapping("/documents")
    @PreAuthorize("hasAnyAuthority('*', 'client.documents:read', 'client:access')")
    @Operation(summary = "List CLIENT_VISIBLE deliverables and documents for the client's authorized organizations")
    public ResponseEntity<PagedResponse<ClientDocumentViewDto>> listDocuments(
            @RequestParam(required = false) Long organizationId,
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "5") Integer pageSize
    ) {
        return ResponseEntity.ok(clientPortalService.listDocuments(
                organizationId, projectId, category, search, page, pageSize));
    }

    @GetMapping("/documents/{id}/download")
    @PreAuthorize("hasAnyAuthority('*', 'client.documents:read', 'client:access')")
    @Operation(summary = "Download a CLIENT_VISIBLE document authorized for the client's organization")
    public ResponseEntity<Resource> downloadDocument(@PathVariable Long id) {
        DocumentDownload download = clientPortalService.downloadClientDocument(id);
        MediaType contentType;
        try {
            contentType = MediaType.parseMediaType(download.mimeType());
        } catch (Exception ex) {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(download.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(contentType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(download.resource());
    }

    @GetMapping("/quotations")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "List client-visible quotations for the client's authorized organizations")
    public ResponseEntity<PagedResponse<ClientQuotationViewDto>> listQuotations(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "5") Integer pageSize
    ) {
        return ResponseEntity.ok(clientPortalService.listQuotations(search, status, page, pageSize));
    }

    @GetMapping("/quotations/{id}/print")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "Prepare printable quotation metadata for the client's organization")
    public ResponseEntity<Map<String, Object>> printQuotation(@PathVariable Long id) {
        return ResponseEntity.ok(clientPortalService.getClientQuotationPrintMetadata(id));
    }

    @GetMapping("/contracts")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "List client-visible contracts for the client's authorized organizations")
    public ResponseEntity<PagedResponse<ClientContractViewDto>> listContracts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "5") Integer pageSize
    ) {
        return ResponseEntity.ok(clientPortalService.listContracts(search, status, page, pageSize));
    }

    @GetMapping("/contracts/{id}/print")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "Prepare printable contract metadata for the client's organization")
    public ResponseEntity<Map<String, Object>> printContract(@PathVariable Long id) {
        return ResponseEntity.ok(clientPortalService.getClientContractPrintMetadata(id));
    }

    @GetMapping("/contracts/{id}/download")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "Download an attached contract document for the client's organization")
    public ResponseEntity<Resource> downloadContract(@PathVariable Long id) {
        ContractDownload download = clientPortalService.downloadClientContract(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.mimeType()))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(download.fileName(), StandardCharsets.UTF_8).build().toString()
                )
                .body(download.resource());
    }

    @GetMapping("/invoices")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "List client-visible invoices and authoritative backend billing summary")
    public ResponseEntity<Map<String, Object>> listInvoices(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "5") Integer pageSize
    ) {
        return ResponseEntity.ok(clientPortalService.listInvoices(search, paymentStatus, page, pageSize));
    }

    @GetMapping("/invoices/{id}/print")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "Prepare printable invoice metadata for the client's organization")
    public ResponseEntity<Map<String, Object>> printInvoice(@PathVariable Long id) {
        return ResponseEntity.ok(clientPortalService.getClientInvoicePrintMetadata(id));
    }

    @PostMapping("/invoices/{id}/payments")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "Submit a client payment reference (UTR/UPI/bank transfer) for finance verification")
    public ResponseEntity<CrmDetailResponse<ClientPaymentRecordDto>> submitInvoicePayment(
            @PathVariable Long id,
            @Valid @RequestBody ClientPaymentSubmissionRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        CrmDetailResponse<ClientPaymentRecordDto> response = idempotencyService.executeIdempotent(
                "CLIENT_INVOICE_PAYMENT:" + actorId + ":" + id,
                idempotencyKey,
                Map.of("actorId", actorId, "invoiceId", id, "request", request),
                actorId,
                HttpStatus.CREATED.value(),
                new TypeReference<CrmDetailResponse<ClientPaymentRecordDto>>() {
                },
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return clientPortalService.submitInvoicePayment(id, request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/payments")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "Submit a direct/advance client payment reference when no invoice is selected")
    public ResponseEntity<CrmDetailResponse<ClientPaymentRecordDto>> submitDirectPayment(
            @Valid @RequestBody ClientPaymentSubmissionRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        CrmDetailResponse<ClientPaymentRecordDto> response = idempotencyService.executeIdempotent(
                "CLIENT_DIRECT_PAYMENT:" + actorId,
                idempotencyKey,
                Map.of("actorId", actorId, "request", request),
                actorId,
                HttpStatus.CREATED.value(),
                new TypeReference<CrmDetailResponse<ClientPaymentRecordDto>>() {
                },
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return clientPortalService.submitDirectPayment(request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/approvals")
    @PreAuthorize("hasAnyAuthority('*', 'client.approvals:read', 'client:access')")
    @Operation(summary = "List deliverable approval requests for the client's authorized organizations")
    public ResponseEntity<PagedResponse<ClientApprovalDto>> listApprovals(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "5") Integer pageSize
    ) {
        return ResponseEntity.ok(clientPortalService.listApprovalsForClient(search, status, page, pageSize));
    }

    @PostMapping("/approvals/{id}/decision")
    @PreAuthorize("hasAnyAuthority('*', 'client.approvals:read', 'client:access')")
    @Operation(summary = "Submit APPROVED or CHANGES_REQUESTED decision for a deliverable approval")
    public ResponseEntity<Map<String, Object>> decideApproval(
            @PathVariable Long id,
            @Valid @RequestBody ApprovalDecisionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientPortalService.submitClientApprovalDecision(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/support")
    @PreAuthorize("hasAnyAuthority('*', 'client.support:read', 'client:access')")
    @Operation(summary = "List client support tickets for the client's organizations")
    public ResponseEntity<PagedResponse<ClientSupportTicketDto>> listSupportTickets(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "5") Integer pageSize
    ) {
        return ResponseEntity.ok(supportDeskService.listClientTickets(search, status, priority, page, pageSize));
    }

    @GetMapping("/support/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'client.support:read', 'client:access')")
    @Operation(summary = "Get client support ticket detail with CLIENT_VISIBLE replies only")
    public ResponseEntity<CrmDetailResponse<ClientSupportTicketDto>> getSupportTicket(@PathVariable Long id) {
        return ResponseEntity.ok(supportDeskService.getClientTicket(id));
    }

    @PostMapping("/support")
    @PreAuthorize("hasAnyAuthority('*', 'client.support:read', 'client:access')")
    @Operation(summary = "Create a new support ticket for the client's organization")
    public ResponseEntity<CrmDetailResponse<ClientSupportTicketDto>> createSupportTicket(
            @Valid @RequestBody ClientTicketCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(supportDeskService.createClientTicket(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/support/{id}/replies")
    @PreAuthorize("hasAnyAuthority('*', 'client.support:read', 'client:access')")
    @Operation(summary = "Reply on an organization-owned support ticket")
    public ResponseEntity<Map<String, Object>> replySupportTicket(
            @PathVariable Long id,
            @Valid @RequestBody ClientTicketReplyRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(supportDeskService.replyClientTicket(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/notifications")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "List client portal notifications for the authenticated client user")
    public ResponseEntity<NotificationListResponse> listNotifications(
            @RequestParam(required = false) Boolean unreadOnly,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(notificationService.listMyNotifications(
                PortalScope.CLIENT, unreadOnly, category, page, pageSize));
    }

    @GetMapping("/notifications/unread-count")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "Get unread client portal notification count")
    public ResponseEntity<UnreadCountResponse> getUnreadNotificationCount() {
        return ResponseEntity.ok(notificationService.getMyUnreadCount(PortalScope.CLIENT));
    }

    @PatchMapping("/notifications/{id}/read")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "Mark a client portal notification as read")
    public ResponseEntity<CrmDetailResponse<NotificationDto>> markNotificationRead(@PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markRead(id, PortalScope.CLIENT));
    }

    @PostMapping("/notifications/mark-all-read")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "Mark all client portal notifications as read")
    public ResponseEntity<Map<String, Object>> markAllNotificationsRead() {
        return ResponseEntity.ok(notificationService.markAllRead(PortalScope.CLIENT));
    }

    @GetMapping("/profile")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "Get client user profile and notification preferences")
    public ResponseEntity<ClientProfileDto> getProfile() {
        return ResponseEntity.ok(clientPortalService.getProfile());
    }

    @PatchMapping("/profile")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "Update client user profile and notification preferences")
    public ResponseEntity<ClientProfileDto> patchProfile(
            @Valid @RequestBody ClientProfileUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientPortalService.updateProfile(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasAnyAuthority('*', 'client:access')")
    @Operation(summary = "Update client user profile and notification preferences")
    public ResponseEntity<ClientProfileDto> putProfile(
            @Valid @RequestBody ClientProfileUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientPortalService.updateProfile(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/project-requests")
    @PreAuthorize("hasAnyAuthority('*', 'client.requests:read', 'client:access')")
    @Operation(summary = "List client-submitted project requests and statuses")
    public ResponseEntity<PagedResponse<ProjectRequestDto>> listProjectRequests(
            @RequestParam(required = false) Long organizationId,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(projectRequestService.listClientRequests(organizationId, status, page, pageSize));
    }

    @GetMapping("/project-requests/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'client.requests:read', 'client:access')")
    @Operation(summary = "Get a client project request detail")
    public ResponseEntity<ProjectRequestDto> getProjectRequest(@PathVariable Long id) {
        return ResponseEntity.ok(projectRequestService.getClientRequest(id));
    }

    @PostMapping("/project-requests")
    @PreAuthorize("hasAnyAuthority('*', 'client.requests:write', 'client:access')")
    @Operation(summary = "Submit a new project request from the Client Portal")
    public ResponseEntity<ProjectRequestDto> submitProjectRequest(
            @Valid @RequestBody ProjectRequestCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectRequestService.submitClientRequest(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping(value = "/project-requests/{id}/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('*', 'client.requests:write', 'client:access')")
    @Operation(summary = "Upload reference document to a client project request")
    public ResponseEntity<DocumentDto> uploadRequestDocument(
            @PathVariable Long id,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String title,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectRequestService.uploadClientRequestReferenceDocument(
                        id, file, title, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/projects/{id}/messages")
    @PreAuthorize("hasAnyAuthority('*', 'client.projects:read', 'client:access')")
    @Operation(summary = "List client-visible messages on a client project")
    public ResponseEntity<List<ProjectMessageDto>> listProjectMessages(@PathVariable Long id) {
        return ResponseEntity.ok(collaborationService.listProjectMessagesForClient(id));
    }

    @PostMapping("/projects/{id}/messages")
    @PreAuthorize("hasAnyAuthority('*', 'client.projects:read', 'client:access')")
    @Operation(summary = "Send a message to the assigned Project Manager on a client project")
    public ResponseEntity<ProjectMessageDto> postProjectMessage(
            @PathVariable Long id,
            @Valid @RequestBody ProjectMessageCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(collaborationService.postProjectMessageAsClient(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/projects/{id}/feedback")
    @PreAuthorize("hasAnyAuthority('*', 'client.projects:read', 'client:access')")
    @Operation(summary = "List submitted feedback and revision requests on a client project")
    public ResponseEntity<List<ClientFeedbackDto>> listProjectFeedback(@PathVariable Long id) {
        return ResponseEntity.ok(collaborationService.listProjectFeedbackForClient(id));
    }

    @PostMapping("/projects/{id}/feedback")
    @PreAuthorize("hasAnyAuthority('*', 'client.projects:read', 'client:access')")
    @Operation(summary = "Submit project feedback or revision request")
    public ResponseEntity<ClientFeedbackDto> submitProjectFeedback(
            @PathVariable Long id,
            @Valid @RequestBody ClientFeedbackCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(collaborationService.submitFeedbackAsClient(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/projects/{id}/confirm-completion")
    @PreAuthorize("hasAnyAuthority('*', 'client.projects:read', 'client:access')")
    @Operation(summary = "Confirm final acceptance/completion of a COMPLETED client project")
    public ResponseEntity<ProjectDto> confirmProjectCompletion(
            @PathVariable Long id,
            @RequestBody(required = false) ProjectCompleteRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(collaborationService.confirmProjectCompletionAsClient(
                id, request != null ? request.note() : null, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/quotations/{id}/decision")
    @PreAuthorize("hasAnyAuthority('*', 'client.billing:read', 'client:access')")
    @Operation(summary = "Accept or reject a sent quotation")
    public ResponseEntity<ClientQuotationViewDto> decideQuotation(
            @PathVariable Long id,
            @RequestBody Map<String, String> payload,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientPortalService.decideQuotation(
                id, payload.get("decision"), payload.get("note"), RequestUtils.resolveClientIp(httpRequest)));
    }
}
