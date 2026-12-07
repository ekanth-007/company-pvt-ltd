package com.friendship.modules.payments.controller;

import com.friendship.dto.response.BillingResponses.PaymentListResponse;
import com.friendship.modules.payments.dto.AdminPaymentsSummaryDto;
import com.friendship.modules.payments.dto.CreatePaymentRequest;
import com.friendship.modules.payments.dto.CreatePaymentResponse;
import com.friendship.modules.payments.dto.CreateStripeCheckoutRequest;
import com.friendship.modules.payments.dto.CreateStripeCheckoutResponse;
import com.friendship.modules.payments.dto.PaymentStatusResponse;
import com.friendship.modules.payments.dto.RefundPaymentRequest;
import com.friendship.modules.payments.dto.VerifyPaymentRequest;
import com.friendship.modules.payments.service.PaymentService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Tag(name = "Razorpay Payment Gateway", description = "Secure server-side order creation, Checkout verification, status/history lookup, refunds, and admin payment operations")
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-order")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Create a Razorpay order with server-calculated amount for an invoice or client advance payment")
    public ResponseEntity<CreatePaymentResponse> createOrder(
            @Valid @RequestBody CreatePaymentRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.createOrder(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/create-checkout-session")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Create a Stripe Checkout Session with server-calculated amount for an invoice or client advance payment")
    public ResponseEntity<CreateStripeCheckoutResponse> createCheckoutSession(
            @Valid @RequestBody CreateStripeCheckoutRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.createStripeCheckoutSession(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/verify")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Verify Razorpay Checkout payment signature via HMAC-SHA256 and confirm capture status")
    public ResponseEntity<PaymentStatusResponse> verifyPayment(
            @Valid @RequestBody VerifyPaymentRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(paymentService.verifyPayment(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/{paymentId}/status")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Fetch authoritative payment status, reference IDs, and refund history")
    public ResponseEntity<PaymentStatusResponse> getPaymentStatus(@PathVariable Long paymentId) {
        return ResponseEntity.ok(paymentService.getPaymentStatus(paymentId));
    }

    @GetMapping("/history/{orderId}")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Get authorized payment history for an invoice/order")
    public ResponseEntity<List<PaymentStatusResponse>> getPaymentHistory(@PathVariable Long orderId) {
        return ResponseEntity.ok(paymentService.getPaymentHistoryByOrderId(orderId));
    }

    @PostMapping("/{paymentId}/refund")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write')")
    @Operation(summary = "Initiate a full or partial Razorpay refund (Admin only)")
    public ResponseEntity<PaymentStatusResponse> refundPayment(
            @PathVariable Long paymentId,
            @Valid @RequestBody(required = false) RefundPaymentRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(paymentService.refundPayment(
                paymentId,
                request,
                RequestUtils.resolveClientIp(httpRequest)
        ));
    }

    @GetMapping("/admin/summary")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "Get Admin payment gateway totals (collected, successful, failed, pending, refunded)")
    public ResponseEntity<AdminPaymentsSummaryDto> getAdminSummary() {
        return ResponseEntity.ok(paymentService.getAdminPaymentsSummary());
    }

    @GetMapping("/admin/transactions")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "Search and filter payment transactions by status, date range, customer, invoice, or reference")
    public ResponseEntity<PaymentListResponse> listAdminTransactions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(paymentService.listAdminTransactions(
                search, status, dateFrom, dateTo, page, pageSize));
    }

    @GetMapping("/admin/export")
    @PreAuthorize("hasAnyAuthority('*', 'billing:read')")
    @Operation(summary = "Export filtered payment transactions as RFC-4180 CSV")
    public ResponseEntity<byte[]> exportAdminTransactions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo
    ) {
        byte[] csv = paymentService.exportAdminTransactionsCsv(search, status, dateFrom, dateTo);
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename("friendship-payments-export.csv", StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(csv);
    }
}
