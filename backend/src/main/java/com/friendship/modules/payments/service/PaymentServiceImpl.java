package com.friendship.modules.payments.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.config.AppProperties;
import com.friendship.dto.response.BillingResponses.BillingSummaryDto;
import com.friendship.dto.response.BillingResponses.PaymentDto;
import com.friendship.dto.response.BillingResponses.PaymentListResponse;
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.OrganizationSetting;
import com.friendship.entity.Payment;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PaymentStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.DuplicateResourceException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.modules.finance.service.FinanceIntegrationService;
import com.friendship.modules.payments.config.RazorpayProperties;
import com.friendship.modules.payments.config.StripeProperties;
import com.friendship.modules.payments.dto.AdminPaymentsSummaryDto;
import com.friendship.modules.payments.dto.CreatePaymentRequest;
import com.friendship.modules.payments.dto.CreatePaymentResponse;
import com.friendship.modules.payments.dto.CreateStripeCheckoutRequest;
import com.friendship.modules.payments.dto.CreateStripeCheckoutResponse;
import com.friendship.modules.payments.dto.PaymentRefundDto;
import com.friendship.modules.payments.dto.PaymentStatusResponse;
import com.friendship.modules.payments.dto.RefundPaymentRequest;
import com.friendship.modules.payments.dto.VerifyPaymentRequest;
import com.friendship.modules.payments.entity.PaymentRefund;
import com.friendship.modules.payments.entity.PaymentWebhookEvent;
import com.friendship.modules.payments.repository.PaymentRefundRepository;
import com.friendship.modules.payments.repository.PaymentWebhookRepository;
import com.friendship.modules.payments.service.RazorpayService.RazorpayOrderResult;
import com.friendship.modules.payments.service.RazorpayService.RazorpayPaymentSnapshot;
import com.friendship.modules.payments.service.RazorpayService.RazorpayRefundResult;
import com.friendship.modules.payments.service.StripeService.StripeCheckoutSessionResult;
import com.friendship.modules.payments.service.StripeService.StripeRefundResult;
import com.friendship.modules.payments.service.StripeService.StripeVerifiedEvent;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.OrganizationSettingRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.BillingService;
import com.friendship.service.NotificationService;
import com.friendship.service.impl.ClientOrganizationResolver;
import com.friendship.service.impl.CrmLookupHelper;
import com.friendship.util.CodeGenerator;
import com.friendship.util.HashUtils;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Currency;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private final PaymentRepository paymentRepository;
    private final PaymentRefundRepository refundRepository;
    private final PaymentWebhookRepository webhookRepository;
    private final InvoiceRepository invoiceRepository;
    private final OrganizationSettingRepository organizationSettingRepository;
    private final UserRepository userRepository;
    private final ClientOrganizationResolver orgResolver;
    private final BillingService billingService;
    private final RazorpayService razorpayService;
    private final RazorpayProperties razorpayProperties;
    private final StripeService stripeService;
    private final StripeProperties stripeProperties;
    private final AppProperties appProperties;
    private final NotificationService notificationService;
    private final CrmLookupHelper helper;
    private final ObjectMapper objectMapper;
    private final FinanceIntegrationService financeIntegrationService;
    private final PlatformTransactionManager txManager;

    private TransactionTemplate tx() {
        return new TransactionTemplate(txManager);
    }

    private TransactionTemplate requiresNewTx() {
        TransactionTemplate tmpl = new TransactionTemplate(txManager);
        tmpl.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return tmpl;
    }

    private record GatewayReservation(
            Long paymentId,
            String receiptNumber,
            Long invoiceId,
            String invoiceNumber,
            Long organizationId,
            long amountMinor,
            BigDecimal payableAmount,
            String currency,
            String customerName,
            String customerEmail,
            String customerPhone,
            String companyName,
            String description
    ) {
    }

    @Override
    public CreatePaymentResponse createOrder(CreatePaymentRequest request, String ipAddress) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        boolean adminAccess = hasBillingAdminAccess();
        String idempotencyKey = PaymentGatewayContext.getIdempotencyKey();

        // Phase A: Lock invoice, reserve PENDING row, commit before external HTTP call
        GatewayReservation res = tx().execute(status -> {
            User currentUser = userRepository.findByIdAndDeletedAtIsNull(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
            OrderContext ctx = resolveOrderContext(
                    request.invoiceId(),
                    request.amount(),
                    request.currency(),
                    currentUser,
                    adminAccess
            );
            long amountInPaise = toMinorUnits(ctx.payableAmount(), ctx.currency());
            String tempOrderCode = generateUniqueReceiptWithPrefix("ORD");

            Payment payment = buildPendingGatewayPayment(
                    tempOrderCode,
                    "RES-" + tempOrderCode,
                    ctx,
                    amountInPaise,
                    "Razorpay Checkout",
                    "RAZORPAY",
                    request.notes()
            );
            payment.setIdempotencyKey(idempotencyKey);
            Payment saved = paymentRepository.save(payment);

            return new GatewayReservation(
                    saved.getId(),
                    saved.getReceiptNumber(),
                    ctx.invoice() != null ? ctx.invoice().getId() : null,
                    ctx.invoice() != null ? ctx.invoice().getInvoiceNumber() : "Direct / Advance Payment",
                    ctx.organization().getId(),
                    amountInPaise,
                    ctx.payableAmount(),
                    ctx.currency(),
                    currentUser.getFullName(),
                    currentUser.getEmail(),
                    currentUser.getPhone() != null ? currentUser.getPhone() : "",
                    resolveCompanyName(),
                    buildPaymentDescription(ctx)
            );
        });

        // Phase B: Call Razorpay API without holding DB row locks
        RazorpayOrderResult orderResult;
        try {
            Map<String, String> notesMap = new LinkedHashMap<>();
            notesMap.put("organizationId", String.valueOf(res.organizationId()));
            if (res.invoiceId() != null) {
                notesMap.put("invoiceId", String.valueOf(res.invoiceId()));
                notesMap.put("invoiceNumber", res.invoiceNumber());
            }
            orderResult = razorpayService.createOrder(
                    res.amountMinor(),
                    res.currency(),
                    res.receiptNumber(),
                    notesMap
            );
        } catch (RuntimeException | Error ex) {
            deleteUnconfirmedReservation(res.paymentId());
            throw ex;
        }

        // Phase C: Persist gateway order ID
        String finalStatus = tx().execute(status -> {
            Payment payment = paymentRepository.findLockedById(res.paymentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Reserved payment record missing."));
            payment.setRazorpayOrderId(orderResult.razorpayOrderId());
            payment.setReferenceNumber(orderResult.razorpayOrderId());
            Payment updated = paymentRepository.save(payment);
            helper.audit("RAZORPAY_ORDER_CREATED", "PAYMENT", updated.getId(), ipAddress);
            return updated.getStatus();
        });

        return new CreatePaymentResponse(
                res.paymentId(),
                res.receiptNumber(),
                res.invoiceId(),
                res.invoiceNumber(),
                orderResult.razorpayOrderId(),
                razorpayProperties.getKeyId(),
                res.amountMinor(),
                res.payableAmount(),
                res.currency(),
                finalStatus,
                res.customerName(),
                res.customerEmail(),
                res.customerPhone(),
                res.companyName(),
                res.description()
        );
    }

    @Override
    public CreateStripeCheckoutResponse createStripeCheckoutSession(
            CreateStripeCheckoutRequest request,
            String ipAddress
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        boolean adminAccess = hasBillingAdminAccess();
        String idempotencyKey = PaymentGatewayContext.getIdempotencyKey();

        // Phase A: Lock invoice, reserve PENDING row, release lock
        GatewayReservation res = tx().execute(status -> {
            User currentUser = userRepository.findByIdAndDeletedAtIsNull(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found."));
            OrderContext ctx = resolveOrderContext(
                    request.invoiceId(),
                    request.amount(),
                    request.currency(),
                    currentUser,
                    adminAccess
            );
            long amountMinor = toMinorUnits(ctx.payableAmount(), ctx.currency());
            String tempOrderCode = generateUniqueReceiptWithPrefix("ORD");

            Payment pending = buildPendingGatewayPayment(
                    tempOrderCode,
                    "RES-" + tempOrderCode,
                    ctx,
                    amountMinor,
                    "Stripe Checkout",
                    "STRIPE",
                    request.notes()
            );
            pending.setIdempotencyKey(idempotencyKey);
            Payment saved = paymentRepository.save(pending);

            return new GatewayReservation(
                    saved.getId(),
                    saved.getReceiptNumber(),
                    ctx.invoice() != null ? ctx.invoice().getId() : null,
                    ctx.invoice() != null ? ctx.invoice().getInvoiceNumber() : "Direct / Advance Payment",
                    ctx.organization().getId(),
                    amountMinor,
                    ctx.payableAmount(),
                    ctx.currency(),
                    currentUser.getFullName(),
                    currentUser.getEmail(),
                    currentUser.getPhone() != null ? currentUser.getPhone() : "",
                    resolveCompanyName(),
                    buildPaymentDescription(ctx)
            );
        });

        // Phase B: Call Stripe API outside DB lock with idempotency key
        StripeCheckoutSessionResult session;
        try {
            Map<String, String> metadata = new LinkedHashMap<>();
            metadata.put("paymentId", String.valueOf(res.paymentId()));
            metadata.put("organizationId", String.valueOf(res.organizationId()));
            if (res.invoiceId() != null) {
                metadata.put("invoiceId", String.valueOf(res.invoiceId()));
                metadata.put("invoiceNumber", res.invoiceNumber());
            }

            String baseUrl = helper.firstNonBlank(appProperties.getMail().getFrontendBaseUrl(), "http://localhost:5173")
                    .replaceAll("/+$", "");
            String successUrl = baseUrl + "/client/billing?tab=invoices&stripe_status=success&paymentId=" + res.paymentId();
            String cancelUrl = baseUrl + "/client/billing?tab=invoices&stripe_status=cancelled&paymentId=" + res.paymentId();

            PaymentGatewayContext.setIdempotencyKey(
                    idempotencyKey != null && !idempotencyKey.isBlank()
                            ? idempotencyKey
                            : "chk_ref_" + res.paymentId()
            );
            try {
                session = stripeService.createCheckoutSession(
                        res.amountMinor(),
                        res.currency(),
                        res.companyName() + " — " + res.description(),
                        res.customerEmail(),
                        String.valueOf(res.paymentId()),
                        successUrl,
                        cancelUrl,
                        metadata
                );
            } finally {
                PaymentGatewayContext.clear();
            }
        } catch (RuntimeException | Error ex) {
            deleteUnconfirmedReservation(res.paymentId());
            throw ex;
        }

        // Phase C: Save Stripe session ID
        String finalStatus = tx().execute(status -> {
            Payment saved = paymentRepository.findLockedById(res.paymentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Reserved Stripe payment record missing."));
            saved.setStripeCheckoutSessionId(session.sessionId());
            saved.setReferenceNumber(session.sessionId());
            if (session.paymentIntentId() != null && !session.paymentIntentId().isBlank()) {
                saved.setStripePaymentIntentId(session.paymentIntentId());
            }
            Payment updated = paymentRepository.save(saved);
            helper.audit("STRIPE_SESSION_CREATED", "PAYMENT", updated.getId(), ipAddress);
            return updated.getStatus();
        });

        return new CreateStripeCheckoutResponse(
                res.paymentId(),
                res.receiptNumber(),
                res.invoiceId(),
                res.invoiceNumber(),
                session.sessionId(),
                session.checkoutUrl(),
                stripeProperties.getPublishableKey(),
                res.amountMinor(),
                res.payableAmount(),
                res.currency(),
                finalStatus
        );
    }

    private void deleteUnconfirmedReservation(Long paymentId) {
        if (paymentId == null) {
            return;
        }
        try {
            requiresNewTx().executeWithoutResult(status -> paymentRepository.findById(paymentId).ifPresent(p -> {
                if ("PENDING".equalsIgnoreCase(p.getStatus())
                        && p.getRazorpayOrderId() == null
                        && p.getStripeCheckoutSessionId() == null) {
                    paymentRepository.delete(p);
                }
            }));
        } catch (Exception ignored) {
            // Preserve original gateway exception
        }
    }

    @Override
    @Transactional(noRollbackFor = BusinessRuleException.class)
    public PaymentStatusResponse verifyPayment(VerifyPaymentRequest request, String ipAddress) {
        String requestedOrderId = request.razorpayOrderId().trim();
        Payment payment = paymentRepository.findLockedByRazorpayOrderId(requestedOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment order not found."));

        enforcePaymentReadOrOwnerAccess(payment, true);

        String requestedPaymentId = request.razorpayPaymentId().trim();
        String requestedSignature = request.razorpaySignature().trim();

        boolean signatureValid = razorpayService.verifyCheckoutSignature(
                payment.getRazorpayOrderId(),
                requestedPaymentId,
                requestedSignature
        );
        if (!signatureValid) {
            helper.audit("RAZORPAY_SIGNATURE_FAILED", "PAYMENT", payment.getId(), ipAddress);
            throw new BusinessRuleException(
                    "INVALID_PAYMENT_SIGNATURE",
                    "Razorpay payment signature verification failed."
            );
        }

        if (payment.isSignatureVerified() && isSettledOrRefundedStatus(payment.getStatus())) {
            if (requestedPaymentId.equals(payment.getRazorpayPaymentId())) {
                return toStatusResponse(payment);
            }
            throw new BusinessRuleException(
                    "DUPLICATE_PAYMENT",
                    "This order has already been settled under a different payment transaction."
            );
        }

        RazorpayPaymentSnapshot snapshot = razorpayService.fetchPayment(requestedPaymentId);
        if (snapshot.razorpayOrderId() != null
                && !payment.getRazorpayOrderId().equals(snapshot.razorpayOrderId())) {
            throw new BusinessRuleException(
                    "ORDER_MISMATCH",
                    "Gateway payment does not match the expected order."
            );
        }
        long expectedPaise = payment.getAmountInPaise() != null
                ? payment.getAmountInPaise()
                : toPaise(payment.getAmount());
        if (snapshot.amountInPaise() > 0 && snapshot.amountInPaise() != expectedPaise) {
            throw new BusinessRuleException(
                    "AMOUNT_MISMATCH",
                    "Gateway payment amount does not match the authorized order amount."
            );
        }
        if (snapshot.currency() != null && payment.getCurrency() != null
                && !payment.getCurrency().equalsIgnoreCase(snapshot.currency())) {
            throw new BusinessRuleException(
                    "CURRENCY_MISMATCH",
                    "Gateway payment currency does not match the authorized order currency."
            );
        }

        if ("failed".equalsIgnoreCase(snapshot.status())) {
            payment.setRazorpayPaymentId(requestedPaymentId);
            payment.setStatus("FAILED");
            payment.setFailureReason(helper.firstNonBlank(snapshot.failureReason(), "Payment failed at gateway."));
            paymentRepository.save(payment);
            helper.audit("RAZORPAY_PAYMENT_FAILED", "PAYMENT", payment.getId(), ipAddress);
            throw new BusinessRuleException("PAYMENT_FAILED", payment.getFailureReason());
        }

        if (!"captured".equalsIgnoreCase(snapshot.status())) {
            payment.setRazorpayPaymentId(requestedPaymentId);
            payment.setStatus("PENDING");
            paymentRepository.save(payment);
            return toStatusResponse(payment);
        }

        Payment settled = settleGatewayPayment(
                payment,
                requestedPaymentId,
                snapshot.method(),
                true,
                resolveActorName(),
                ipAddress
        );
        return toStatusResponse(settled);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentStatusResponse getPaymentStatus(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));
        enforcePaymentReadOrOwnerAccess(payment, false);
        return toStatusResponse(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentStatusResponse> getPaymentHistoryByOrderId(Long invoiceId) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
        if (!hasBillingReadAccess()) {
            Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
            if (!allowedOrgIds.contains(invoice.getOrganization().getId())) {
                throw new ForbiddenException("Invoice does not belong to your authorized organization.");
            }
        }
        return paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(invoice.getId()).stream()
                .map(this::toStatusResponse)
                .toList();
    }

    @Override
    public Map<String, String> handleRazorpayWebhook(String rawPayload, String signature, String eventIdHeader) {
        if (!razorpayService.verifyWebhookSignature(rawPayload, signature)) {
            throw new ForbiddenException("Invalid Razorpay webhook signature.");
        }

        JsonNode root;
        try {
            root = objectMapper.readTree(rawPayload);
        } catch (Exception ex) {
            throw new BusinessRuleException("INVALID_WEBHOOK_PAYLOAD", "Malformed webhook payload.");
        }

        String eventType = root.path("event").asText("").trim();
        String eventId = helper.firstNonBlank(
                eventIdHeader,
                helper.firstNonBlank(root.path("id").asText(""), HashUtils.sha256Hex(rawPayload))
        );

        PaymentWebhookEvent eventRecord = claimWebhookEvent("RAZORPAY", eventId, eventType, rawPayload);
        if (eventRecord == null) {
            return Map.of("status", "already_processed", "eventId", eventId);
        }

        try {
            tx().executeWithoutResult(status -> {
                PaymentWebhookEvent managed = webhookRepository.findById(eventRecord.getId()).orElse(eventRecord);
                processWebhookEvent(managed.getEventType(), root);
                managed.setProcessed(true);
                managed.setProcessingError(null);
                managed.setProcessedAt(Instant.now());
                webhookRepository.save(managed);
            });
            return Map.of("status", "processed", "eventId", eventId);
        } catch (Exception ex) {
            log.error("Webhook processing error eventId={} type={}: {}",
                    eventId, eventRecord.getEventType(), ex.getMessage());
            recordWebhookFailureInNewTx(eventRecord.getId(), ex.getMessage());
            throw ex;
        }
    }

    @Override
    public Map<String, String> handleStripeWebhook(String rawPayload, String signatureHeader) {
        StripeVerifiedEvent verified = stripeService.verifyAndConstructWebhookEvent(rawPayload, signatureHeader);

        JsonNode root;
        try {
            root = objectMapper.readTree(rawPayload);
        } catch (Exception ex) {
            throw new BusinessRuleException("INVALID_WEBHOOK_PAYLOAD", "Malformed Stripe webhook payload.");
        }

        String eventId = helper.firstNonBlank(verified.eventId(), HashUtils.sha256Hex(rawPayload));
        String eventType = helper.firstNonBlank(verified.eventType(), "unknown");
        PaymentWebhookEvent eventRecord = claimWebhookEvent("STRIPE", eventId, eventType, rawPayload);
        if (eventRecord == null) {
            return Map.of("status", "already_processed", "eventId", eventId);
        }

        try {
            tx().executeWithoutResult(status -> {
                PaymentWebhookEvent managed = webhookRepository.findById(eventRecord.getId()).orElse(eventRecord);
                processStripeWebhookEvent(managed.getEventType(), root);
                managed.setProcessed(true);
                managed.setProcessingError(null);
                managed.setProcessedAt(Instant.now());
                webhookRepository.save(managed);
            });
            return Map.of("status", "processed", "eventId", eventId);
        } catch (Exception ex) {
            log.error("Stripe webhook processing error eventId={} type={}: {}",
                    eventId, eventRecord.getEventType(), ex.getMessage());
            recordWebhookFailureInNewTx(eventRecord.getId(), ex.getMessage());
            throw ex;
        }
    }

    private PaymentWebhookEvent claimWebhookEvent(String provider, String eventId, String eventType, String rawPayload) {
        try {
            return requiresNewTx().execute(status -> {
                PaymentWebhookEvent existing = "STRIPE".equals(provider)
                        ? webhookRepository.findByStripeEventId(eventId).orElse(null)
                        : webhookRepository.findByRazorpayEventId(eventId).orElse(null);
                if (existing != null && existing.isProcessed()) {
                    return null;
                }
                PaymentWebhookEvent record = existing != null ? existing : new PaymentWebhookEvent();
                record.setProvider(provider);
                if ("STRIPE".equals(provider)) {
                    record.setStripeEventId(eventId);
                } else {
                    record.setRazorpayEventId(eventId);
                }
                record.setEventType(eventType == null || eventType.isBlank() ? "unknown" : eventType);
                record.setPayload(rawPayload);
                record.setReceivedAt(Instant.now());
                return webhookRepository.saveAndFlush(record);
            });
        } catch (DataIntegrityViolationException ex) {
            for (int i = 0; i < 10; i++) {
                PaymentWebhookEvent existing = requiresNewTx().execute(status -> "STRIPE".equals(provider)
                        ? webhookRepository.findByStripeEventId(eventId).orElse(null)
                        : webhookRepository.findByRazorpayEventId(eventId).orElse(null));
                if (existing != null && existing.isProcessed()) {
                    return null;
                }
                try {
                    Thread.sleep(40L);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
            throw new DuplicateResourceException("Webhook event " + eventId + " is currently being processed.");
        }
    }

    private void recordWebhookFailureInNewTx(Long eventRecordId, String errorMessage) {
        if (eventRecordId == null) {
            return;
        }
        try {
            requiresNewTx().executeWithoutResult(status -> webhookRepository.findById(eventRecordId).ifPresent(rec -> {
                rec.setProcessed(false);
                rec.setProcessingError(truncate(errorMessage, 480));
                webhookRepository.save(rec);
            }));
        } catch (Exception ignored) {
            // Preserve original exception
        }
    }

    private record RefundPrep(
            Long refundRecordId,
            boolean isStripe,
            String gatewayPaymentRef,
            long amountMinor,
            BigDecimal requestedAmount,
            String reason,
            String idempotencyKey
    ) {
    }

    @Override
    public PaymentStatusResponse refundPayment(Long paymentId, RefundPaymentRequest request, String ipAddress) {
        String callerKey = PaymentGatewayContext.getIdempotencyKey();

        // Phase A: Lock Payment, validate remaining refundable, commit INITIATED refund record
        RefundPrep prep = tx().execute(status -> {
            Payment payment = paymentRepository.findLockedById(paymentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));

            String provider = payment.getGatewayProvider() != null
                    ? payment.getGatewayProvider().trim().toUpperCase(Locale.ROOT)
                    : "";
            boolean isRazorpay = "RAZORPAY".equals(provider)
                    && payment.getRazorpayPaymentId() != null
                    && !payment.getRazorpayPaymentId().isBlank();
            boolean isStripe = "STRIPE".equals(provider)
                    && payment.getStripePaymentIntentId() != null
                    && !payment.getStripePaymentIntentId().isBlank();
            if (!isRazorpay && !isStripe) {
                throw new BusinessRuleException(
                        "REFUND_NOT_SUPPORTED",
                        "Only settled Razorpay or Stripe online payments with a gateway transaction reference can be refunded."
                );
            }
            String currentStatus = payment.getStatus() != null ? payment.getStatus().toUpperCase() : "";
            if (!"SETTLED".equals(currentStatus) && !"RECONCILED".equals(currentStatus)
                    && !"PARTIALLY_REFUNDED".equals(currentStatus)) {
                throw new BusinessRuleException(
                        "PAYMENT_NOT_REFUNDABLE",
                        "Only settled or partially refunded payments can be refunded."
                );
            }

            BigDecimal alreadyRefunded = payment.getRefundedAmount() != null
                    ? payment.getRefundedAmount().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            BigDecimal remainingRefundable = payment.getAmount().subtract(alreadyRefunded).setScale(2, RoundingMode.HALF_UP);
            if (remainingRefundable.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("ALREADY_REFUNDED", "This payment has already been refunded in full.");
            }

            BigDecimal requestedAmount = request != null && request.amount() != null
                    ? request.amount().setScale(2, RoundingMode.HALF_UP)
                    : remainingRefundable;
            if (requestedAmount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("INVALID_REFUND_AMOUNT", "Refund amount must be greater than zero.");
            }
            if (requestedAmount.compareTo(remainingRefundable) > 0) {
                throw new BusinessRuleException(
                        "REFUND_EXCEEDS_BALANCE",
                        "Refund amount (" + requestedAmount + ") exceeds remaining refundable amount (" + remainingRefundable + ")."
                );
            }

            long amountMinor = toMinorUnits(requestedAmount, payment.getCurrency());
            String reason = request != null ? helper.trimToNull(request.reason()) : null;
            User actor = helper.getCurrentActorOrNull();
            String refundIdempKey = (callerKey != null && !callerKey.isBlank())
                    ? callerKey
                    : "REFUND-" + paymentId + "-" + UUID.randomUUID();

            PaymentRefund refund = new PaymentRefund();
            refund.setPayment(payment);
            refund.setAmount(requestedAmount);
            refund.setAmountInPaise(amountMinor);
            refund.setCurrency(payment.getCurrency());
            refund.setStatus("INITIATED");
            refund.setReason(reason);
            refund.setIdempotencyKey(refundIdempKey);
            refund.setInitiatedByUserId(actor != null ? actor.getId() : null);
            PaymentRefund saved = refundRepository.save(refund);

            return new RefundPrep(
                    saved.getId(),
                    isStripe,
                    isStripe ? payment.getStripePaymentIntentId() : payment.getRazorpayPaymentId(),
                    amountMinor,
                    requestedAmount,
                    reason,
                    refundIdempKey
            );
        });

        // Phase B: Execute gateway refund outside DB lock
        String gatewayRefundId;
        String gatewayRefundStatus;
        try {
            PaymentGatewayContext.setIdempotencyKey(prep.idempotencyKey());
            try {
                if (prep.isStripe()) {
                    StripeRefundResult stripeRefund = stripeService.createRefund(
                            prep.gatewayPaymentRef(),
                            prep.amountMinor(),
                            prep.reason()
                    );
                    gatewayRefundId = stripeRefund.stripeRefundId();
                    gatewayRefundStatus = helper.firstNonBlank(stripeRefund.status(), "succeeded").toUpperCase();
                } else {
                    RazorpayRefundResult refundResult = razorpayService.createRefund(
                            prep.gatewayPaymentRef(),
                            prep.amountMinor(),
                            prep.reason()
                    );
                    gatewayRefundId = refundResult.razorpayRefundId();
                    gatewayRefundStatus = helper.firstNonBlank(refundResult.status(), "processed").toUpperCase();
                }
            } finally {
                PaymentGatewayContext.clear();
            }
        } catch (RuntimeException | Error ex) {
            markRefundFailedInNewTx(prep.refundRecordId());
            throw ex;
        }

        // Phase C: Finalize refund record, payment balance, invoice & ledger
        return tx().execute(status -> {
            Payment payment = paymentRepository.findLockedById(paymentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));
            PaymentRefund refund = refundRepository.findById(prep.refundRecordId())
                    .orElseThrow(() -> new ResourceNotFoundException("Initiated refund record not found."));

            if (prep.isStripe()) {
                refund.setStripeRefundId(gatewayRefundId);
            } else {
                refund.setRazorpayRefundId(gatewayRefundId);
            }
            refund.setStatus(gatewayRefundStatus);
            PaymentRefund savedRefund = refundRepository.save(refund);

            recalculateRefundAndInvoiceState(payment);
            String refundKey = prep.isStripe() && savedRefund.getStripeRefundId() != null
                    ? "STR-" + savedRefund.getStripeRefundId()
                    : savedRefund.getRazorpayRefundId() != null
                            ? "RP-" + savedRefund.getRazorpayRefundId()
                            : "REF-" + savedRefund.getId();
            financeIntegrationService.onPaymentRefunded(payment, prep.requestedAmount(), prep.reason(), refundKey);
            helper.audit("PAYMENT_REFUNDED", "PAYMENT", payment.getId(), ipAddress);

            Invoice invoice = payment.getInvoice();
            notificationService.notifyOrganizationClients(
                    payment.getOrganization().getId(),
                    "Payment refund initiated — " + payment.getReceiptNumber(),
                    "Refund of " + payment.getCurrency() + " " + prep.requestedAmount()
                            + " for payment " + payment.getReceiptNumber() + " has been processed.",
                    "BILLING",
                    NotificationSeverity.INFO,
                    invoice != null ? "INVOICE" : "PAYMENT",
                    invoice != null ? invoice.getId() : payment.getId(),
                    "/client/billing?tab=invoices",
                    "View billing"
            );

            return toStatusResponse(payment);
        });
    }

    private void markRefundFailedInNewTx(Long refundRecordId) {
        if (refundRecordId == null) {
            return;
        }
        try {
            requiresNewTx().executeWithoutResult(status -> refundRepository.findById(refundRecordId).ifPresent(r -> {
                r.setStatus("FAILED");
                r.setIdempotencyKey(null);
                refundRepository.save(r);
            }));
        } catch (Exception ignored) {
            // Preserve original exception
        }
    }

    @Override
    @Transactional
    public PaymentStatusResponse cancelPendingPayment(Long paymentId, String ipAddress) {
        Payment payment = paymentRepository.findLockedById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));
        enforcePaymentReadOrOwnerAccess(payment, false);
        if ("PENDING".equalsIgnoreCase(payment.getStatus())) {
            payment.setStatus("CANCELLED");
            payment.setFailureReason("Cancelled by user before payment completion.");
            paymentRepository.save(payment);
            helper.audit("GATEWAY_PAYMENT_CANCELLED", "PAYMENT", payment.getId(), ipAddress);
        }
        return toStatusResponse(payment);
    }

    @Override
    @Scheduled(fixedDelay = 900_000L, initialDelay = 120_000L)
    public void reconcileStalePendingPayments() {
        Instant expireCutoff = Instant.now().minusSeconds(1800);
        Instant checkCutoff = Instant.now().minusSeconds(900);
        List<Payment> stale = paymentRepository.findStalePendingPayments(checkCutoff);
        for (Payment candidate : stale) {
            try {
                tx().executeWithoutResult(status -> {
                    Payment p = paymentRepository.findLockedById(candidate.getId()).orElse(null);
                    if (p == null || !"PENDING".equalsIgnoreCase(p.getStatus())) {
                        return;
                    }
                    if ("RAZORPAY".equalsIgnoreCase(p.getGatewayProvider())
                            && p.getRazorpayPaymentId() != null
                            && !p.getRazorpayPaymentId().isBlank()
                            && razorpayProperties.isConfigured()) {
                        RazorpayPaymentSnapshot snap = razorpayService.fetchPayment(p.getRazorpayPaymentId());
                        if ("captured".equalsIgnoreCase(snap.status())) {
                            settleGatewayPayment(p, p.getRazorpayPaymentId(), snap.method(), true,
                                    "Gateway Reconciler", "scheduler");
                            return;
                        }
                        if ("failed".equalsIgnoreCase(snap.status())) {
                            markPaymentFailed(p, helper.firstNonBlank(snap.failureReason(), "Expired/failed at Razorpay."),
                                    "GATEWAY_RECONCILE_FAILED");
                            return;
                        }
                    }
                    if (p.getCreatedAt() != null && p.getCreatedAt().isBefore(expireCutoff)) {
                        p.setStatus("EXPIRED");
                        p.setFailureReason("Checkout session expired before gateway confirmation.");
                        paymentRepository.save(p);
                        helper.audit("GATEWAY_SESSION_EXPIRED", "PAYMENT", p.getId(), "scheduler");
                    }
                });
            } catch (Exception ex) {
                log.warn("Stale pending reconciliation skipped for paymentId={}: {}",
                        candidate.getId(), ex.getMessage());
            }
        }
    }

    @Override
    @Transactional(readOnly = true)
    public AdminPaymentsSummaryDto getAdminPaymentsSummary() {
        PaymentListResponse list = billingService.listPayments(null, null, null, null, 1, 1);
        BillingSummaryDto s = list.summary();
        BigDecimal totalCollected = paymentRepository.sumNetCollectedSettledPayments()
                .setScale(2, RoundingMode.HALF_UP);
        return new AdminPaymentsSummaryDto(
                s.currency(),
                totalCollected,
                s.successfulCount(),
                s.failedCount(),
                s.pendingCount(),
                s.totalRefunded()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentListResponse listAdminTransactions(
            String search,
            String status,
            LocalDate dateFrom,
            LocalDate dateTo,
            Integer page,
            Integer pageSize
    ) {
        return billingService.listPayments(search, status, dateFrom, dateTo, page, pageSize);
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportAdminTransactionsCsv(String search, String status, LocalDate dateFrom, LocalDate dateTo) {
        PaymentListResponse response = billingService.listPayments(search, status, dateFrom, dateTo, 1, 500);
        StringBuilder csv = new StringBuilder();
        csv.append("Receipt Number,Gateway,Razorpay Order ID,Razorpay Payment ID,Stripe Session ID,Stripe PaymentIntent ID,Invoice,Client,Amount,Refunded,Currency,Method,Status,Paid At\n");
        for (PaymentDto row : response.items()) {
            csv.append(csvCell(row.receiptNumber())).append(',')
                    .append(csvCell(row.gatewayProvider())).append(',')
                    .append(csvCell(row.razorpayOrderId())).append(',')
                    .append(csvCell(row.razorpayPaymentId())).append(',')
                    .append(csvCell(row.stripeCheckoutSessionId())).append(',')
                    .append(csvCell(row.stripePaymentIntentId())).append(',')
                    .append(csvCell(row.invoiceNumber())).append(',')
                    .append(csvCell(row.clientName())).append(',')
                    .append(csvCell(row.amount() != null ? row.amount().toPlainString() : "0.00")).append(',')
                    .append(csvCell(row.refundedAmount() != null ? row.refundedAmount().toPlainString() : "0.00")).append(',')
                    .append(csvCell(row.currency())).append(',')
                    .append(csvCell(row.paymentMethodLabel())).append(',')
                    .append(csvCell(row.status())).append(',')
                    .append(csvCell(row.paidAt() != null ? row.paidAt().toString() : ""))
                    .append('\n');
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private void processWebhookEvent(String eventType, JsonNode root) {
        JsonNode paymentEntity = root.path("payload").path("payment").path("entity");
        JsonNode orderEntity = root.path("payload").path("order").path("entity");
        JsonNode refundEntity = root.path("payload").path("refund").path("entity");

        switch (eventType) {
            case "payment.captured" -> {
                String orderId = textOrNull(paymentEntity, "order_id");
                String rpPaymentId = textOrNull(paymentEntity, "id");
                String method = textOrNull(paymentEntity, "method");
                if (orderId != null) {
                    paymentRepository.findLockedByRazorpayOrderId(orderId).ifPresent(payment -> {
                        if (!isSettledOrRefundedStatus(payment.getStatus())) {
                            settleGatewayPayment(payment, rpPaymentId, method, true, "Razorpay Webhook", "webhook");
                        }
                    });
                }
            }
            case "order.paid" -> {
                String orderId = textOrNull(orderEntity, "id");
                String rpPaymentId = textOrNull(paymentEntity, "id");
                String method = textOrNull(paymentEntity, "method");
                if (orderId != null) {
                    paymentRepository.findLockedByRazorpayOrderId(orderId).ifPresent(payment -> {
                        if (!isSettledOrRefundedStatus(payment.getStatus())) {
                            settleGatewayPayment(payment, rpPaymentId, method, true, "Razorpay Webhook", "webhook");
                        }
                    });
                }
            }
            case "payment.failed" -> {
                String orderId = textOrNull(paymentEntity, "order_id");
                String rpPaymentId = textOrNull(paymentEntity, "id");
                String reason = helper.firstNonBlank(
                        textOrNull(paymentEntity, "error_description"),
                        helper.firstNonBlank(
                                textOrNull(paymentEntity, "error_reason"),
                                "Payment failed via Razorpay webhook."
                        )
                );
                if (orderId != null) {
                    paymentRepository.findLockedByRazorpayOrderId(orderId).ifPresent(payment -> {
                        if (!isSettledOrRefundedStatus(payment.getStatus())) {
                            if (rpPaymentId != null) {
                                payment.setRazorpayPaymentId(rpPaymentId);
                            }
                            payment.setStatus("FAILED");
                            payment.setFailureReason(truncate(reason, 480));
                            paymentRepository.save(payment);
                            helper.audit("RAZORPAY_WEBHOOK_FAILED", "PAYMENT", payment.getId(), "webhook");
                        }
                    });
                }
            }
            case "refund.created", "refund.processed" -> {
                String rpRefundId = textOrNull(refundEntity, "id");
                String rpPaymentId = textOrNull(refundEntity, "payment_id");
                long refundPaise = refundEntity.path("amount").asLong(0);
                String rpStatus = helper.firstNonBlank(textOrNull(refundEntity, "status"), "processed").toUpperCase();
                if (rpPaymentId != null && refundPaise > 0) {
                    paymentRepository.findLockedByRazorpayPaymentId(rpPaymentId).ifPresent(payment -> {
                        PaymentRefund refund = rpRefundId != null
                                ? refundRepository.findByRazorpayRefundId(rpRefundId).orElseGet(PaymentRefund::new)
                                : new PaymentRefund();
                        refund.setPayment(payment);
                        refund.setRazorpayRefundId(rpRefundId);
                        refund.setAmountInPaise(refundPaise);
                        refund.setAmount(BigDecimal.valueOf(refundPaise, 2));
                        refund.setCurrency(payment.getCurrency());
                        refund.setStatus(rpStatus);
                        PaymentRefund savedRefund = refundRepository.save(refund);
                        recalculateRefundAndInvoiceState(payment);
                        String refundKey = rpRefundId != null ? "RP-" + rpRefundId : "REF-" + savedRefund.getId();
                        financeIntegrationService.onPaymentRefunded(payment, savedRefund.getAmount(), savedRefund.getReason(), refundKey);
                        helper.audit("RAZORPAY_WEBHOOK_REFUND", "PAYMENT", payment.getId(), "webhook");
                    });
                }
            }
            default -> log.debug("Ignoring unhandled Razorpay webhook event type={}", eventType);
        }
    }

    private void processStripeWebhookEvent(String eventType, JsonNode root) {
        JsonNode dataObject = root.path("data").path("object");
        switch (eventType) {
            case "checkout.session.completed", "checkout.session.async_payment_succeeded" -> {
                String sessionId = textOrNull(dataObject, "id");
                String paymentIntentId = textOrNull(dataObject, "payment_intent");
                String paymentStatus = textOrNull(dataObject, "payment_status");
                long amountTotal = dataObject.path("amount_total").asLong(-1L);
                Long metadataPaymentId = parseLongOrNull(textOrNull(dataObject.path("metadata"), "paymentId"));

                Payment payment = findLockedStripePayment(sessionId, paymentIntentId, metadataPaymentId);
                if (payment == null) {
                    return;
                }
                if (sessionId != null) {
                    payment.setStripeCheckoutSessionId(sessionId);
                }
                if (paymentIntentId != null) {
                    payment.setStripePaymentIntentId(paymentIntentId);
                }

                long expectedMinor = payment.getAmountInPaise() != null
                        ? payment.getAmountInPaise()
                        : toMinorUnits(payment.getAmount(), payment.getCurrency());
                if (amountTotal >= 0 && amountTotal != expectedMinor) {
                    throw new BusinessRuleException(
                            "AMOUNT_MISMATCH",
                            "Stripe Checkout session amount does not match authorized order amount."
                    );
                }
                String sessionCurrency = textOrNull(dataObject, "currency");
                if (sessionCurrency != null && payment.getCurrency() != null
                        && !payment.getCurrency().equalsIgnoreCase(sessionCurrency)) {
                    throw new BusinessRuleException(
                            "CURRENCY_MISMATCH",
                            "Stripe Checkout session currency does not match authorized order currency."
                    );
                }

                if ("checkout.session.async_payment_succeeded".equals(eventType)
                        || "paid".equalsIgnoreCase(paymentStatus)) {
                    if (!isSettledOrRefundedStatus(payment.getStatus())) {
                        settleStripePayment(payment, sessionId, paymentIntentId, "Stripe Checkout", "Stripe Webhook");
                    }
                } else {
                    paymentRepository.save(payment);
                }
            }
            case "checkout.session.async_payment_failed" -> {
                String sessionId = textOrNull(dataObject, "id");
                String paymentIntentId = textOrNull(dataObject, "payment_intent");
                Long metadataPaymentId = parseLongOrNull(textOrNull(dataObject.path("metadata"), "paymentId"));
                Payment payment = findLockedStripePayment(sessionId, paymentIntentId, metadataPaymentId);
                if (payment != null && !isSettledOrRefundedStatus(payment.getStatus())) {
                    if (paymentIntentId != null) {
                        payment.setStripePaymentIntentId(paymentIntentId);
                    }
                    markPaymentFailed(payment, "Asynchronous Stripe payment failed.", "STRIPE_WEBHOOK_FAILED");
                }
            }
            case "payment_intent.succeeded" -> {
                String paymentIntentId = textOrNull(dataObject, "id");
                long amountMinor = dataObject.hasNonNull("amount_received") && dataObject.path("amount_received").asLong(0) > 0
                        ? dataObject.path("amount_received").asLong(-1L)
                        : dataObject.path("amount").asLong(-1L);
                Long metadataPaymentId = parseLongOrNull(textOrNull(dataObject.path("metadata"), "paymentId"));

                Payment payment = findLockedStripePayment(null, paymentIntentId, metadataPaymentId);
                if (payment == null) {
                    return;
                }
                long expectedMinor = payment.getAmountInPaise() != null
                        ? payment.getAmountInPaise()
                        : toMinorUnits(payment.getAmount(), payment.getCurrency());
                if (amountMinor >= 0 && amountMinor != expectedMinor) {
                    throw new BusinessRuleException(
                            "AMOUNT_MISMATCH",
                            "Stripe PaymentIntent amount does not match authorized order amount."
                    );
                }
                String piCurrency = textOrNull(dataObject, "currency");
                if (piCurrency != null && payment.getCurrency() != null
                        && !payment.getCurrency().equalsIgnoreCase(piCurrency)) {
                    throw new BusinessRuleException(
                            "CURRENCY_MISMATCH",
                            "Stripe PaymentIntent currency does not match authorized order currency."
                    );
                }
                if (!isSettledOrRefundedStatus(payment.getStatus())) {
                    settleStripePayment(payment, payment.getStripeCheckoutSessionId(), paymentIntentId,
                            "Stripe Card / Online", "Stripe Webhook");
                }
            }
            case "payment_intent.payment_failed" -> {
                String paymentIntentId = textOrNull(dataObject, "id");
                Long metadataPaymentId = parseLongOrNull(textOrNull(dataObject.path("metadata"), "paymentId"));
                String reason = helper.firstNonBlank(
                        textOrNull(dataObject.path("last_payment_error"), "message"),
                        "Payment failed at Stripe."
                );
                Payment payment = findLockedStripePayment(null, paymentIntentId, metadataPaymentId);
                if (payment != null && !isSettledOrRefundedStatus(payment.getStatus())) {
                    if (paymentIntentId != null) {
                        payment.setStripePaymentIntentId(paymentIntentId);
                    }
                    markPaymentFailed(payment, reason, "STRIPE_PAYMENT_FAILED");
                }
            }
            case "refund.created" -> {
                String stripeRefundId = textOrNull(dataObject, "id");
                String paymentIntentId = textOrNull(dataObject, "payment_intent");
                long refundMinor = dataObject.path("amount").asLong(0);
                String status = helper.firstNonBlank(textOrNull(dataObject, "status"), "succeeded").toUpperCase();
                String reason = textOrNull(dataObject.path("metadata"), "reason");
                if (paymentIntentId != null && refundMinor > 0) {
                    paymentRepository.findLockedByStripePaymentIntentId(paymentIntentId).ifPresent(payment ->
                            upsertStripeRefund(payment, stripeRefundId, refundMinor, status, reason));
                }
            }
            case "charge.refunded" -> {
                String paymentIntentId = textOrNull(dataObject, "payment_intent");
                if (paymentIntentId == null) {
                    return;
                }
                paymentRepository.findLockedByStripePaymentIntentId(paymentIntentId).ifPresent(payment -> {
                    JsonNode refundsData = dataObject.path("refunds").path("data");
                    if (refundsData.isArray() && !refundsData.isEmpty()) {
                        for (JsonNode refNode : refundsData) {
                            String stripeRefundId = textOrNull(refNode, "id");
                            long refundMinor = refNode.path("amount").asLong(0);
                            String status = helper.firstNonBlank(textOrNull(refNode, "status"), "succeeded").toUpperCase();
                            String reason = textOrNull(refNode.path("metadata"), "reason");
                            if (refundMinor > 0) {
                                upsertStripeRefund(payment, stripeRefundId, refundMinor, status, reason);
                            }
                        }
                    } else {
                        long totalRefundedMinor = dataObject.path("amount_refunded").asLong(0);
                        String chargeId = textOrNull(dataObject, "id");
                        long alreadyRecordedMinor = toMinorUnits(
                                payment.getRefundedAmount() != null ? payment.getRefundedAmount() : BigDecimal.ZERO,
                                payment.getCurrency()
                        );
                        long deltaMinor = totalRefundedMinor - alreadyRecordedMinor;
                        if (deltaMinor > 0) {
                            String syntheticId = chargeId != null ? "ch_ref_" + chargeId : null;
                            upsertStripeRefund(payment, syntheticId, deltaMinor, "SUCCEEDED", "Stripe charge refund");
                        }
                    }
                });
            }
            default -> log.debug("Ignoring unhandled Stripe webhook event type={}", eventType);
        }
    }

    private Payment findLockedStripePayment(String sessionId, String paymentIntentId, Long metadataPaymentId) {
        if (sessionId != null) {
            Payment bySession = paymentRepository.findLockedByStripeCheckoutSessionId(sessionId).orElse(null);
            if (bySession != null) {
                return bySession;
            }
        }
        if (paymentIntentId != null) {
            Payment byPi = paymentRepository.findLockedByStripePaymentIntentId(paymentIntentId).orElse(null);
            if (byPi != null) {
                return byPi;
            }
        }
        if (metadataPaymentId != null) {
            return paymentRepository.findLockedById(metadataPaymentId).orElse(null);
        }
        return null;
    }

    private void upsertStripeRefund(
            Payment payment,
            String stripeRefundId,
            long refundMinor,
            String status,
            String reason
    ) {
        PaymentRefund refund = stripeRefundId != null
                ? refundRepository.findByStripeRefundId(stripeRefundId).orElseGet(PaymentRefund::new)
                : new PaymentRefund();
        refund.setPayment(payment);
        refund.setStripeRefundId(stripeRefundId);
        refund.setAmountInPaise(refundMinor);
        refund.setAmount(fromMinorUnits(refundMinor, payment.getCurrency()));
        refund.setCurrency(payment.getCurrency());
        refund.setStatus(status);
        if (reason != null) {
            refund.setReason(reason);
        }
        PaymentRefund savedRefund = refundRepository.save(refund);
        recalculateRefundAndInvoiceState(payment);
        String refundKey = stripeRefundId != null ? "STR-" + stripeRefundId : "REF-" + savedRefund.getId();
        financeIntegrationService.onPaymentRefunded(payment, savedRefund.getAmount(), reason, refundKey);
        helper.audit("STRIPE_WEBHOOK_REFUND", "PAYMENT", payment.getId(), "webhook");
    }

    private void markPaymentFailed(Payment payment, String reason, String auditAction) {
        payment.setStatus("FAILED");
        payment.setFailureReason(truncate(reason, 480));
        paymentRepository.save(payment);
        helper.audit(auditAction, "PAYMENT", payment.getId(), "webhook");
    }

    private Payment settleStripePayment(
            Payment payment,
            String sessionId,
            String paymentIntentId,
            String methodLabel,
            String issuerName
    ) {
        if (sessionId != null && !sessionId.isBlank()) {
            payment.setStripeCheckoutSessionId(sessionId);
        }
        if (paymentIntentId != null && !paymentIntentId.isBlank()) {
            payment.setStripePaymentIntentId(paymentIntentId);
            payment.setReferenceNumber(paymentIntentId);
        } else if (sessionId != null && !sessionId.isBlank()) {
            payment.setReferenceNumber(sessionId);
        }
        payment.setGatewayProvider("STRIPE");
        payment.setMethodLabel(methodLabel);
        return completeSettledGatewayPayment(payment, true, issuerName, "STRIPE_PAYMENT_CAPTURED", "webhook");
    }

    private Payment settleGatewayPayment(
            Payment payment,
            String razorpayPaymentId,
            String method,
            boolean verified,
            String issuerName,
            String ipAddress
    ) {
        if (razorpayPaymentId != null && !razorpayPaymentId.isBlank()) {
            payment.setRazorpayPaymentId(razorpayPaymentId);
            payment.setReferenceNumber(razorpayPaymentId);
        }
        if (method != null && !method.isBlank()) {
            payment.setMethodLabel("Razorpay (" + method.trim().toUpperCase() + ")");
        }
        payment.setGatewayProvider("RAZORPAY");
        return completeSettledGatewayPayment(payment, verified, issuerName, "RAZORPAY_PAYMENT_CAPTURED", ipAddress);
    }

    private Payment completeSettledGatewayPayment(
            Payment payment,
            boolean verified,
            String issuerName,
            String auditAction,
            String ipAddress
    ) {
        if (payment.getReceiptNumber() == null || payment.getReceiptNumber().startsWith("ORD-")) {
            payment.setReceiptNumber(generateUniqueReceiptWithPrefix("RCPT"));
        }
        payment.setStatus("SETTLED");
        payment.setSignatureVerified(verified);
        payment.setFailureReason(null);
        payment.setPaidAt(Instant.now());
        payment.setReceiptIssuedAt(Instant.now());
        payment.setReceiptIssuedBy(issuerName);
        Payment saved = paymentRepository.save(payment);

        Invoice invoice = saved.getInvoice();
        BigDecimal balanceDue = invoice != null
                ? billingService.recalculateInvoiceSettlement(invoice)
                : BigDecimal.ZERO;
        financeIntegrationService.onClientPaymentSettled(saved);

        helper.audit(auditAction, "PAYMENT", saved.getId(), ipAddress);

        String message = invoice != null
                ? "Online payment of " + saved.getCurrency() + " " + saved.getAmount()
                        + " against " + invoice.getInvoiceNumber() + " succeeded (Balance due: " + balanceDue + ")."
                : "Online advance payment of " + saved.getCurrency() + " " + saved.getAmount() + " succeeded.";

        notificationService.notifyOrganizationClients(
                saved.getOrganization().getId(),
                "Payment confirmed — receipt " + saved.getReceiptNumber(),
                message,
                "BILLING",
                NotificationSeverity.SUCCESS,
                invoice != null ? "INVOICE" : "PAYMENT",
                invoice != null ? invoice.getId() : saved.getId(),
                "/client/billing?tab=invoices",
                "View receipt"
        );
        return saved;
    }

    private void recalculateRefundAndInvoiceState(Payment payment) {
        BigDecimal totalRefunded = refundRepository.findByPaymentIdOrderByCreatedAtDescIdDesc(payment.getId()).stream()
                .filter(r -> !"FAILED".equalsIgnoreCase(r.getStatus()))
                .map(PaymentRefund::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        if (totalRefunded.compareTo(payment.getAmount()) > 0) {
            totalRefunded = payment.getAmount();
        }
        payment.setRefundedAmount(totalRefunded);
        if (totalRefunded.compareTo(payment.getAmount()) >= 0) {
            payment.setStatus("REFUNDED");
        } else if (totalRefunded.compareTo(BigDecimal.ZERO) > 0) {
            payment.setStatus("PARTIALLY_REFUNDED");
        }
        paymentRepository.save(payment);
        if (payment.getInvoice() != null) {
            billingService.recalculateInvoiceSettlement(payment.getInvoice());
        }
    }

    private PaymentStatusResponse toStatusResponse(Payment p) {
        List<PaymentRefundDto> refunds = refundRepository.findByPaymentIdOrderByCreatedAtDescIdDesc(p.getId()).stream()
                .map(r -> new PaymentRefundDto(
                        r.getId(),
                        r.getRazorpayRefundId(),
                        r.getStripeRefundId(),
                        r.getAmount(),
                        r.getAmountInPaise(),
                        r.getCurrency(),
                        r.getStatus(),
                        r.getReason(),
                        r.getInitiatedByUserId(),
                        r.getCreatedAt()
                ))
                .toList();
        BigDecimal refunded = p.getRefundedAmount() != null ? p.getRefundedAmount() : BigDecimal.ZERO;
        boolean settledOrPartialRefund = "SETTLED".equalsIgnoreCase(p.getStatus())
                || "RECONCILED".equalsIgnoreCase(p.getStatus())
                || "PARTIALLY_REFUNDED".equalsIgnoreCase(p.getStatus());
        boolean isRazorpayRefundable = "RAZORPAY".equalsIgnoreCase(p.getGatewayProvider())
                && p.getRazorpayPaymentId() != null
                && !p.getRazorpayPaymentId().isBlank();
        boolean isStripeRefundable = "STRIPE".equalsIgnoreCase(p.getGatewayProvider())
                && p.getStripePaymentIntentId() != null
                && !p.getStripePaymentIntentId().isBlank();
        boolean canRefund = hasBillingAdminAccess()
                && (isRazorpayRefundable || isStripeRefundable)
                && settledOrPartialRefund
                && p.getAmount().subtract(refunded).compareTo(BigDecimal.ZERO) > 0;

        return new PaymentStatusResponse(
                p.getId(),
                p.getReceiptNumber(),
                p.getReferenceNumber(),
                p.getInvoice() != null ? p.getInvoice().getId() : null,
                p.getInvoice() != null ? p.getInvoice().getInvoiceNumber() : "Direct / Advance Payment",
                p.getOrganization().getId(),
                p.getOrganization().getName(),
                p.getAmount(),
                p.getAmountInPaise() != null ? p.getAmountInPaise() : toMinorUnits(p.getAmount(), p.getCurrency()),
                refunded,
                p.getCurrency(),
                p.getStatus(),
                p.getMethodLabel(),
                p.getGatewayProvider(),
                p.getRazorpayOrderId(),
                p.getRazorpayPaymentId(),
                p.getStripeCheckoutSessionId(),
                p.getStripePaymentIntentId(),
                p.isSignatureVerified(),
                p.getFailureReason(),
                p.getPaidAt(),
                p.getUpdatedAt(),
                refunds,
                Map.of(
                        "canRefund", canRefund,
                        "canPrintReceipt", isSettledOrRefundedStatus(p.getStatus())
                )
        );
    }

    private void enforcePaymentReadOrOwnerAccess(Payment payment, boolean writeAction) {
        boolean hasAdmin = writeAction ? hasBillingAdminAccess() : hasBillingReadAccess();
        if (hasAdmin) {
            return;
        }
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        if (!allowedOrgIds.contains(payment.getOrganization().getId())) {
            throw new ForbiddenException("Payment does not belong to your authorized organization.");
        }
    }

    private boolean hasBillingAdminAccess() {
        return SecurityUtils.hasAuthority("*") || SecurityUtils.hasAuthority("billing:write");
    }

    private boolean hasBillingReadAccess() {
        return SecurityUtils.hasAuthority("*")
                || SecurityUtils.hasAuthority("billing:read")
                || SecurityUtils.hasAuthority("billing:write");
    }

    private boolean isSettledOrRefundedStatus(String status) {
        if (status == null) {
            return false;
        }
        String upper = status.toUpperCase();
        return "SETTLED".equals(upper)
                || "RECONCILED".equals(upper)
                || "PARTIALLY_REFUNDED".equals(upper)
                || "REFUNDED".equals(upper);
    }

    private String resolveActorName() {
        User actor = helper.getCurrentActorOrNull();
        return actor != null ? actor.getFullName() : "Friendship Online Gateway";
    }

    private String generateUniqueReceiptWithPrefix(String prefix) {
        String code = CodeGenerator.nextPrefixedCode(prefix, paymentRepository.count() + 1L);
        while (paymentRepository.existsByReceiptNumberIgnoreCase(code)) {
            code = CodeGenerator.nextPrefixedCode(prefix, paymentRepository.count() + 1L);
        }
        return code;
    }

    private record OrderContext(
            Invoice invoice,
            Organization organization,
            BigDecimal payableAmount,
            String currency
    ) {
    }

    private OrderContext resolveOrderContext(
            Long invoiceId,
            BigDecimal requestedAmount,
            String requestedCurrency,
            User currentUser,
            boolean isAdmin
    ) {
        if (invoiceId != null) {
            Invoice invoice = invoiceRepository.findLockedById(invoiceId)
                    .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
            if (!isAdmin) {
                Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
                if (!allowedOrgIds.contains(invoice.getOrganization().getId())) {
                    throw new ForbiddenException("Invoice does not belong to your authorized organization.");
                }
            }
            if (invoice.getPaymentStatus() == PaymentStatus.DRAFT
                    || invoice.getPaymentStatus() == PaymentStatus.VOID
                    || invoice.getPaymentStatus() == PaymentStatus.CANCELLED) {
                throw new BusinessRuleException(
                        "INVALID_INVOICE_STATE",
                        "Payments cannot be initiated for DRAFT, VOID, or CANCELLED invoices."
                );
            }
            BigDecimal balanceDue = invoice.getBalanceDue() != null
                    ? invoice.getBalanceDue().setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            if (balanceDue.compareTo(BigDecimal.ZERO) <= 0
                    || invoice.getPaymentStatus() == PaymentStatus.PAID) {
                throw new BusinessRuleException("INVOICE_ALREADY_PAID", "Invoice is already settled in full.");
            }
            BigDecimal payableAmount = requestedAmount != null
                    ? requestedAmount.setScale(2, RoundingMode.HALF_UP)
                    : balanceDue;
            if (payableAmount.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("INVALID_AMOUNT", "Payment amount must be greater than zero.");
            }
            if (payableAmount.compareTo(balanceDue) > 0) {
                throw new BusinessRuleException(
                        "OVERPAYMENT_REJECTED",
                        "Payment amount (" + payableAmount + ") exceeds remaining balance due (" + balanceDue + ")."
                );
            }
            BigDecimal openPending = paymentRepository.sumPendingAmountByInvoiceId(invoice.getId());
            BigDecimal unreservedBalance = balanceDue.subtract(
                    openPending != null ? openPending : BigDecimal.ZERO).max(BigDecimal.ZERO);
            if (payableAmount.compareTo(unreservedBalance) > 0) {
                throw new BusinessRuleException(
                        "PENDING_ORDER_ALREADY_OPEN",
                        "An active online payment session (" + openPending + ") is already pending for this invoice. Please complete or cancel it first."
                );
            }
            String currency = helper.firstNonBlank(invoice.getCurrency(), "INR").toUpperCase(Locale.ROOT);
            if (requestedCurrency != null && !requestedCurrency.isBlank()
                    && !currency.equalsIgnoreCase(requestedCurrency.trim())) {
                throw new BusinessRuleException(
                        "CURRENCY_MISMATCH",
                        "Requested currency does not match authoritative invoice currency (" + currency + ")."
                );
            }
            return new OrderContext(invoice, invoice.getOrganization(), payableAmount, currency);
        }

        if (requestedAmount == null || requestedAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException(
                    "AMOUNT_REQUIRED",
                    "A positive payment amount is required for direct or advance payments."
            );
        }
        BigDecimal payableAmount = requestedAmount.setScale(2, RoundingMode.HALF_UP);
        if (isAdmin && !SecurityUtils.hasAuthority("client:access")) {
            throw new BusinessRuleException(
                    "INVOICE_ID_REQUIRED",
                    "Select an invoice when initiating an admin gateway payment."
            );
        }
        Organization organization = orgResolver.ensureOrganizationForClientUser(currentUser);
        String currency = organizationSettingRepository.findById(1L)
                .map(OrganizationSetting::getDefaultCurrency)
                .filter(c -> c != null && !c.isBlank())
                .orElse("INR")
                .toUpperCase(Locale.ROOT);
        if (requestedCurrency != null && !requestedCurrency.isBlank()
                && !currency.equalsIgnoreCase(requestedCurrency.trim())) {
            throw new BusinessRuleException(
                    "CURRENCY_MISMATCH",
                    "Requested currency does not match supported platform currency (" + currency + ")."
            );
        }
        return new OrderContext(null, organization, payableAmount, currency);
    }

    private Payment buildPendingGatewayPayment(
            String receiptNumber,
            String referenceNumber,
            OrderContext ctx,
            long amountMinor,
            String methodLabel,
            String gatewayProvider,
            String notes
    ) {
        Payment payment = new Payment();
        payment.setReceiptNumber(receiptNumber);
        payment.setReferenceNumber(referenceNumber);
        payment.setInvoice(ctx.invoice());
        payment.setOrganization(ctx.organization());
        payment.setPaidAt(Instant.now());
        payment.setAmount(ctx.payableAmount());
        payment.setAmountInPaise(amountMinor);
        payment.setCurrency(ctx.currency());
        payment.setMethodLabel(methodLabel);
        payment.setGatewayProvider(gatewayProvider);
        payment.setStatus("PENDING");
        payment.setSignatureVerified(false);
        payment.setRefundedAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        payment.setNotes(helper.trimToNull(notes));
        return payment;
    }

    private String resolveCompanyName() {
        return organizationSettingRepository.findById(1L)
                .map(OrganizationSetting::getCompanyName)
                .filter(n -> n != null && !n.isBlank())
                .orElse("Friendship IT Services");
    }

    private String buildPaymentDescription(OrderContext ctx) {
        return ctx.invoice() != null
                ? "Payment for Invoice " + ctx.invoice().getInvoiceNumber()
                : "Project / Advance Payment — " + ctx.organization().getName();
    }

    private static long toPaise(BigDecimal amount) {
        return toMinorUnits(amount, "INR");
    }

    private static long toMinorUnits(BigDecimal amount, String currencyCode) {
        int fractionDigits = resolveFractionDigits(currencyCode);
        return amount.setScale(fractionDigits, RoundingMode.HALF_UP)
                .movePointRight(fractionDigits)
                .longValueExact();
    }

    private static BigDecimal fromMinorUnits(long minorUnits, String currencyCode) {
        int fractionDigits = resolveFractionDigits(currencyCode);
        return BigDecimal.valueOf(minorUnits, fractionDigits).setScale(2, RoundingMode.HALF_UP);
    }

    private static int resolveFractionDigits(String currencyCode) {
        if (currencyCode == null || currencyCode.isBlank()) {
            return 2;
        }
        try {
            int digits = Currency.getInstance(currencyCode.trim().toUpperCase(Locale.ROOT)).getDefaultFractionDigits();
            return Math.max(0, digits);
        } catch (IllegalArgumentException ex) {
            return 2;
        }
    }

    private static Long parseLongOrNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(value.trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String textOrNull(JsonNode node, String field) {
        if (node == null || node.isMissingNode() || !node.hasNonNull(field)) {
            return null;
        }
        String value = node.path(field).asText("").trim();
        return value.isEmpty() ? null : value;
    }

    private static String truncate(String value, int maxLen) {
        if (value == null) {
            return null;
        }
        return value.length() <= maxLen ? value : value.substring(0, maxLen);
    }

    private static String csvCell(String raw) {
        String text = raw == null ? "" : raw;
        if (text.contains(",") || text.contains("\"") || text.contains("\n") || text.contains("\r")) {
            return "\"" + text.replace("\"", "\"\"") + "\"";
        }
        return text;
    }
}
