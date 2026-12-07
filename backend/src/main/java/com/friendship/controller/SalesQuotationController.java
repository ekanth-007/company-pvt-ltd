package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.QuotationActionRequest;
import com.friendship.dto.request.QuotationSendRequest;
import com.friendship.dto.request.QuotationUpsertRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.QuotationDto;
import com.friendship.dto.response.QuotationDto.QuotationVersionDto;
import com.friendship.service.SalesQuotationService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sales/quotations")
@RequiredArgsConstructor
@Tag(name = "Sales & Quotations", description = "Server-calculated quotations, approvals, sending, and version history")
public class SalesQuotationController {

    private final SalesQuotationService quotationService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'quotations:read')")
    @Operation(summary = "List quotations with search, status filter, pagination, and sorting")
    public ResponseEntity<PagedResponse<QuotationDto>> listQuotations(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long clientId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(quotationService.listQuotations(search, status, clientId, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'quotations:read')")
    @Operation(summary = "Get quotation detail with server-computed line items and version history")
    public ResponseEntity<CrmDetailResponse<QuotationDto>> getQuotation(@PathVariable Long id) {
        return ResponseEntity.ok(quotationService.getQuotation(id));
    }

    @GetMapping("/{id}/versions")
    @PreAuthorize("hasAnyAuthority('*', 'quotations:read')")
    @Operation(summary = "Get immutable version and status history for a quotation")
    public ResponseEntity<Map<String, List<QuotationVersionDto>>> getVersions(@PathVariable Long id) {
        return ResponseEntity.ok(Map.of("items", quotationService.getVersions(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'quotations:write')")
    @Operation(summary = "Create a quotation with server-calculated line totals, discounts, and taxes")
    public ResponseEntity<CrmDetailResponse<QuotationDto>> createQuotation(
            @Valid @RequestBody QuotationUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(quotationService.createQuotation(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'quotations:write')")
    @Operation(summary = "Update a DRAFT or PENDING_APPROVAL quotation and recalculate totals")
    public ResponseEntity<CrmDetailResponse<QuotationDto>> updateQuotation(
            @PathVariable Long id,
            @Valid @RequestBody QuotationUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(quotationService.updateQuotation(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/{id}/submit-approval")
    @PreAuthorize("hasAnyAuthority('*', 'quotations:write')")
    @Operation(summary = "Submit a DRAFT quotation for internal approval")
    public ResponseEntity<CrmDetailResponse<QuotationDto>> submitForApproval(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) QuotationActionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(quotationService.submitForApproval(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAnyAuthority('*', 'quotations:write')")
    @Operation(summary = "Approve a PENDING_APPROVAL quotation")
    public ResponseEntity<CrmDetailResponse<QuotationDto>> approveQuotation(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) QuotationActionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(quotationService.approveQuotation(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyAuthority('*', 'quotations:write')")
    @Operation(summary = "Reject a PENDING_APPROVAL or SENT quotation")
    public ResponseEntity<CrmDetailResponse<QuotationDto>> rejectQuotation(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) QuotationActionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(quotationService.rejectQuotation(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/{id}/send")
    @PreAuthorize("hasAnyAuthority('*', 'quotations:write')")
    @Operation(summary = "Send an APPROVED quotation to the client contact")
    public ResponseEntity<CrmDetailResponse<QuotationDto>> sendQuotation(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) QuotationSendRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(quotationService.sendQuotation(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete quotation")
    public ResponseEntity<MessageResponse> deleteQuotation(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        quotationService.deleteQuotation(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Quotation deleted."));
    }
}
