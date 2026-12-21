package com.friendship.modules.payments.controller;

import com.friendship.dto.response.BillingResponses.PaymentListResponse;
import com.friendship.entity.Invoice;
import com.friendship.modules.payments.dto.AdminPaymentsSummaryDto;
import com.friendship.modules.payments.dto.CreatePaymentRequest;
import com.friendship.modules.payments.dto.CreatePaymentResponse;
import com.friendship.modules.payments.dto.CreateStripeCheckoutRequest;
import com.friendship.modules.payments.dto.CreateStripeCheckoutResponse;
import com.friendship.modules.payments.dto.PaymentStatusResponse;
import com.friendship.modules.payments.dto.RefundPaymentRequest;
import com.friendship.modules.payments.dto.VerifyPaymentRequest;
import com.friendship.modules.payments.service.PaymentGatewayContext;
import com.friendship.modules.payments.service.PaymentIdempotencyService;
import com.friendship.modules.payments.service.PaymentService;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.security.CustomUserDetails;
import com.friendship.security.SecurityUtils;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.util.RequestUtils;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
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
    private final PaymentIdempotencyService idempotencyService;
    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;
    private final ObjectMapper objectMapper;

    @PostMapping("/create-order")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Create a Razorpay order with server-calculated amount for an invoice or client advance payment")
    public ResponseEntity<CreatePaymentResponse> createOrder(
            @Valid @RequestBody CreatePaymentRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);

        CreatePaymentResponse response;
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            response = createGatewayOrderWithoutClientKey(request, actorId, ip);
        } else {
            response = idempotencyService.executeIdempotent(
                    "RAZORPAY_CREATE_ORDER:" + actorId,
                    idempotencyKey,
                    Map.of("actorId", actorId, "request", request),
                    actorId,
                    HttpStatus.CREATED.value(),
                    CreatePaymentResponse.class,
                    () -> executeCreateOrder(request, ip, idempotencyKey)
            );
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    private CreatePaymentResponse executeCreateOrder(CreatePaymentRequest request, String ip, String key) {
        PaymentGatewayContext.setIdempotencyKey(key);
        try {
            return paymentService.createOrder(request, ip);
        } finally {
            PaymentGatewayContext.clear();
        }
    }

    /**
     * Server-enforced single pending gateway order per actor + invoice when the client did not
     * supply an idempotency key. The reservation is claimed through the idempotency records
     * unique (scope, key) constraint, so concurrent duplicate settlement attempts are rejected
     * with 422 instead of creating duplicate payments or colliding on receipt numbers.
     */
    private CreatePaymentResponse createGatewayOrderWithoutClientKey(
            CreatePaymentRequest request, Long actorId, String ip
    ) {
        if (request.invoiceId() == null) {
            // Direct/advance payment without an invoice: the client should supply an idempotency key.
            return executeCreateOrder(request, ip, null);
        }
        String scope = "RAZORPAY_CREATE_ORDER:" + actorId;
        String key = "inv:" + request.invoiceId();
        PaymentIdempotencyService.ClaimOutcome claim = idempotencyService.tryClaimReservation(
                scope, key, Map.of("actorId", actorId, "request", request), actorId
        );
        boolean proceed;
        switch (claim.claim()) {
            case CLAIMED -> proceed = true;
            case DUPLICATE_IN_PROGRESS ->
                throw new BusinessRuleException(
                        "PENDING_ORDER_ALREADY_OPEN",
                        "An active online payment session is already pending for this invoice. "
                                + "Complete or cancel it before creating another."
                );
            case DUPLICATE_COMPLETED -> {
                Invoice invoice = invoiceRepository.findById(request.invoiceId())
                        .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
                BigDecimal openPending = paymentRepository.sumPendingAmountByInvoiceId(invoice.getId());
                BigDecimal balanceDue = invoice.getBalanceDue() != null
                        ? invoice.getBalanceDue()
                        : BigDecimal.ZERO;
                boolean hasActivePending = openPending != null && openPending.compareTo(BigDecimal.ZERO) > 0;
                if (hasActivePending || balanceDue.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new BusinessRuleException(
                            "DUPLICATE_SETTLEMENT",
                            "A payment order for this invoice is already in progress or the invoice "
                                    + "is settled in full. Complete or cancel it before creating another."
                    );
                }
                // Remaining-balance payment: reuse the completed reservation for a fresh attempt.
                proceed = true;
            }
            default -> throw new IllegalStateException("Unexpected idempotency claim outcome");
        }
        // No client idempotency key: the payment's idempotency_key stays NULL (the UNIQUE constraint on
        // payments.idempotency_key allows multiple NULLs). The "inv:<invoiceId>" key is only used to claim
        // the reservation record, not to stamp the payment.
        PaymentGatewayContext.setIdempotencyKey(null);
        try {
            CreatePaymentResponse created = paymentService.createOrder(request, ip);
            String responseJson;
            try {
                responseJson = objectMapper.writeValueAsString(created);
            } catch (JsonProcessingException ex) {
                throw new IllegalStateException("Unable to serialize idempotent response.", ex);
            }
            idempotencyService.markCompleted(
                    claim.recordId(), HttpStatus.CREATED.value(), responseJson
            );
            return created;
        } catch (RuntimeException | Error ex) {
            idempotencyService.deleteClaimSafely(claim.recordId());
            throw ex;
        } finally {
            PaymentGatewayContext.clear();
        }
    }

    @PostMapping("/create-checkout-session")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Create a Stripe Checkout Session with server-calculated amount for an invoice or client advance payment")
    public ResponseEntity<CreateStripeCheckoutResponse> createCheckoutSession(
            @Valid @RequestBody CreateStripeCheckoutRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);

        CreateStripeCheckoutResponse response;
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            response = createCheckoutSessionWithoutClientKey(request, actorId, ip);
        } else {
            response = idempotencyService.executeIdempotent(
                    "STRIPE_CREATE_SESSION:" + actorId,
                    idempotencyKey,
                    Map.of("actorId", actorId, "request", request),
                    actorId,
                    HttpStatus.CREATED.value(),
                    CreateStripeCheckoutResponse.class,
                    () -> executeCreateStripeSession(request, ip, idempotencyKey)
            );
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    private CreateStripeCheckoutResponse executeCreateStripeSession(
            CreateStripeCheckoutRequest request, String ip, String key
    ) {
        PaymentGatewayContext.setIdempotencyKey(key);
        try {
            return paymentService.createStripeCheckoutSession(request, ip);
        } finally {
            PaymentGatewayContext.clear();
        }
    }

    private CreateStripeCheckoutResponse createCheckoutSessionWithoutClientKey(
            CreateStripeCheckoutRequest request, Long actorId, String ip
    ) {
        if (request.invoiceId() == null) {
            return executeCreateStripeSession(request, ip, null);
        }
        String scope = "STRIPE_CREATE_SESSION:" + actorId;
        String key = "inv:" + request.invoiceId();
        PaymentIdempotencyService.ClaimOutcome claim = idempotencyService.tryClaimReservation(
                scope, key, Map.of("actorId", actorId, "request", request), actorId
        );
        boolean proceed;
        switch (claim.claim()) {
            case CLAIMED -> proceed = true;
            case DUPLICATE_IN_PROGRESS ->
                throw new BusinessRuleException(
                        "PENDING_ORDER_ALREADY_OPEN",
                        "An active online payment session is already pending for this invoice. "
                                + "Complete or cancel it before creating another."
                );
            case DUPLICATE_COMPLETED -> {
                Invoice invoice = invoiceRepository.findById(request.invoiceId())
                        .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
                BigDecimal openPending = paymentRepository.sumPendingAmountByInvoiceId(invoice.getId());
                BigDecimal balanceDue = invoice.getBalanceDue() != null
                        ? invoice.getBalanceDue()
                        : BigDecimal.ZERO;
                boolean hasActivePending = openPending != null && openPending.compareTo(BigDecimal.ZERO) > 0;
                if (hasActivePending || balanceDue.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new BusinessRuleException(
                            "DUPLICATE_SETTLEMENT",
                            "A checkout session for this invoice is already in progress or the invoice "
                                    + "is settled in full. Complete or cancel it before creating another."
                    );
                }
                proceed = true;
            }
            default -> throw new IllegalStateException("Unexpected idempotency claim outcome");
        }
        // No client idempotency key: the payment's idempotency_key stays NULL (the UNIQUE constraint on
        // payments.idempotency_key allows multiple NULLs). The "inv:<invoiceId>" key is only used to claim
        // the reservation record, not to stamp the payment.
        PaymentGatewayContext.setIdempotencyKey(null);
        try {
            CreateStripeCheckoutResponse created = paymentService.createStripeCheckoutSession(request, ip);
            String responseJson;
            try {
                responseJson = objectMapper.writeValueAsString(created);
            } catch (JsonProcessingException ex) {
                throw new IllegalStateException("Unable to serialize idempotent response.", ex);
            }
            idempotencyService.markCompleted(
                    claim.recordId(), HttpStatus.CREATED.value(), responseJson
            );
            return created;
        } catch (RuntimeException | Error ex) {
            idempotencyService.deleteClaimSafely(claim.recordId());
            throw ex;
        } finally {
            PaymentGatewayContext.clear();
        }
    }

    @PostMapping("/verify")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Verify Razorpay Checkout payment signature via HMAC-SHA256 and confirm capture status")
    public ResponseEntity<PaymentStatusResponse> verifyPayment(
            @Valid @RequestBody VerifyPaymentRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        return ResponseEntity.ok(idempotencyService.executeIdempotent(
                "RAZORPAY_VERIFY:" + actorId,
                idempotencyKey,
                Map.of("actorId", actorId, "request", request),
                actorId,
                HttpStatus.OK.value(),
                PaymentStatusResponse.class,
                () -> paymentService.verifyPayment(request, ip)
        ));
    }

    @PostMapping("/{paymentId}/cancel")
    @PreAuthorize("hasAnyAuthority('*', 'billing:write', 'client:access', 'client.billing:read')")
    @Operation(summary = "Cancel an open PENDING online checkout session so another payment attempt can proceed")
    public ResponseEntity<PaymentStatusResponse> cancelPendingPayment(
            @PathVariable Long paymentId,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(paymentService.cancelPendingPayment(paymentId, RequestUtils.resolveClientIp(httpRequest)));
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
    @Operation(summary = "Initiate a full or partial Razorpay or Stripe refund (Admin only)")
    public ResponseEntity<PaymentStatusResponse> refundPayment(
            @PathVariable Long paymentId,
            @Valid @RequestBody(required = false) RefundPaymentRequest request,
            HttpServletRequest httpRequest
    ) {
        String idempotencyKey = PaymentIdempotencyService.extractKey(httpRequest);
        Long actorId = SecurityUtils.getCurrentUser().map(CustomUserDetails::getId).orElse(0L);
        String ip = RequestUtils.resolveClientIp(httpRequest);
        return ResponseEntity.ok(idempotencyService.executeIdempotent(
                "PAYMENT_REFUND:" + actorId + ":" + paymentId,
                idempotencyKey,
                Map.of("actorId", actorId, "paymentId", paymentId, "request", request != null ? request : Map.of()),
                actorId,
                HttpStatus.OK.value(),
                PaymentStatusResponse.class,
                () -> {
                    PaymentGatewayContext.setIdempotencyKey(idempotencyKey);
                    try {
                        return paymentService.refundPayment(paymentId, request, ip);
                    } finally {
                        PaymentGatewayContext.clear();
                    }
                }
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
