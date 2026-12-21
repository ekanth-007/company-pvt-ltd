package com.friendship.controller;

import com.fasterxml.jackson.core.type.TypeReference;
import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BillingRequests.InvoiceCreateRequest;
import com.friendship.dto.request.BillingRequests.InvoiceStatusPatchRequest;
import com.friendship.dto.request.BillingRequests.PaymentRecordRequest;
import com.friendship.dto.request.BillingRequests.PaymentVerificationRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ExpenseStatusPatchRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ExpenseUpsertRequest;
import com.friendship.dto.response.BillingResponses.InvoiceDto;
import com.friendship.dto.response.BillingResponses.InvoiceListResponse;
import com.friendship.dto.response.BillingResponses.PaymentDto;
import com.friendship.dto.response.BillingResponses.PaymentListResponse;
import com.friendship.dto.response.CompanyWorkflowResponses.ExpenseDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.modules.payments.service.PaymentGatewayContext;
import com.friendship.modules.payments.service.PaymentIdempotencyService;
import com.friendship.security.CustomUserDetails;
import com.friendship.security.SecurityUtils;
import com.friendship.service.BillingService;
import com.friendship.service.ExpenseService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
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
@RequestMapping("/api/billing")
@RequiredArgsConstructor
@Tag(name = "Billing, Invoices & Payments", description = "Authoritative backend invoice calculations, payment recording, and receipt tracking")
public class BillingController {

    private final BillingService billingService;
    private final ExpenseService expenseService;
    private final PaymentIdempotencyService idempotencyService;

    @GetMapping("/invoices")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "List invoices with search, payment status filter, pagination, and backend summary")
    public ResponseEntity<InvoiceListResponse> listInvoices(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String paymentStatus,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(billingService.listInvoices(search, paymentStatus, page, pageSize));
    }

    @GetMapping("/invoices/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "Get invoice detail with server-computed line items and payment receipts")
    public ResponseEntity<CrmDetailResponse<InvoiceDto>> getInvoice(@PathVariable Long id) {
        return ResponseEntity.ok(billingService.getInvoice(id));
    }

    @GetMapping("/invoices/{id}/print")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "Prepare printable invoice metadata")
    public ResponseEntity<Map<String, Object>> printInvoice(@PathVariable Long id) {
        return ResponseEntity.ok(billingService.getInvoicePrintMetadata(id));
    }

    @PostMapping("/invoices")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write')")
    @Operation(summary = "Create an invoice with server-authoritative totals and tax calculations")
    public ResponseEntity<CrmDetailResponse<InvoiceDto>> createInvoice(
            @Valid @RequestBody InvoiceCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(billingService.createInvoice(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/invoices/{id}/status")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write')")
    @Operation(summary = "Update invoice lifecycle status (e.g., DRAFT to ISSUED/UNPAID or OVERDUE)")
    public ResponseEntity<CrmDetailResponse<InvoiceDto>> updateInvoiceStatus(
            @PathVariable Long id,
            @Valid @RequestBody InvoiceStatusPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(billingService.updateInvoiceStatus(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/invoices/{id}/payments")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write')")
    @Operation(summary = "Record a payment against an invoice and recalculate paidAmount, balanceDue, and status")
    public ResponseEntity<CrmDetailResponse<PaymentDto>> recordInvoicePayment(
            @PathVariable Long id,
            @Valid @RequestBody PaymentRecordRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        CrmDetailResponse<PaymentDto> response = idempotencyService.executeIdempotent(
                "BILLING_INVOICE_PAYMENT:" + actorId + ":" + id,
                idempotencyKey,
                Map.of("actorId", actorId, "invoiceId", id, "request", request),
                actorId,
                HttpStatus.CREATED.value(),
                new TypeReference<CrmDetailResponse<PaymentDto>>() {
                },
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return billingService.recordPayment(id, request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/payments")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "List recorded payment transactions and receipt metadata")
    public ResponseEntity<PaymentListResponse> listPayments(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(billingService.listPayments(search, status, dateFrom, dateTo, page, pageSize));
    }

    @PostMapping("/payments")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write')")
    @Operation(summary = "Record a payment transaction referencing an invoice ID")
    public ResponseEntity<CrmDetailResponse<PaymentDto>> recordPayment(
            @Valid @RequestBody PaymentRecordRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        CrmDetailResponse<PaymentDto> response = idempotencyService.executeIdempotent(
                "BILLING_RECORD_PAYMENT:" + actorId,
                idempotencyKey,
                Map.of("actorId", actorId, "request", request),
                actorId,
                HttpStatus.CREATED.value(),
                new TypeReference<CrmDetailResponse<PaymentDto>>() {
                },
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return billingService.recordPayment(null, request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PatchMapping("/payments/{id}/verify")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write')")
    @Operation(summary = "Approve or reject a client-submitted payment reference")
    public ResponseEntity<CrmDetailResponse<PaymentDto>> verifyPayment(
            @PathVariable Long id,
            @Valid @RequestBody PaymentVerificationRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(billingService.verifyPayment(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/payments/{id}/{action}")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "Prepare printable or downloadable payment receipt metadata")
    public ResponseEntity<Map<String, Object>> handlePaymentDocumentAction(
            @PathVariable Long id,
            @PathVariable String action
    ) {
        return ResponseEntity.ok(billingService.getPaymentDocumentMetadata(id, action));
    }

    @DeleteMapping("/invoices/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin delete unpaid invoice")
    public ResponseEntity<MessageResponse> deleteInvoice(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        billingService.deleteInvoice(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Invoice deleted."));
    }

    @GetMapping("/expenses")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read', 'expenses:read')")
    @Operation(summary = "List company and project expenses")
    public ResponseEntity<PagedResponse<ExpenseDto>> listExpenses(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long projectId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(expenseService.listExpenses(search, category, status, projectId, page, pageSize));
    }

    @PostMapping("/expenses")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'expenses:write')")
    @Operation(summary = "Record a company or project expense")
    public ResponseEntity<ExpenseDto> createExpense(
            @Valid @RequestBody ExpenseUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(expenseService.createExpense(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/expenses/{id}/status")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'expenses:write')")
    @Operation(summary = "Update expense approval or reimbursement status")
    public ResponseEntity<ExpenseDto> updateExpenseStatus(
            @PathVariable Long id,
            @Valid @RequestBody ExpenseStatusPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(expenseService.updateExpenseStatus(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/expenses/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'expenses:write')")
    @Operation(summary = "Delete an expense record")
    public ResponseEntity<MessageResponse> deleteExpense(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        expenseService.deleteExpense(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Expense deleted."));
    }
}
