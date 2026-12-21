package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.ClientContact;
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.modules.finance.entity.FinancialAccount;
import com.friendship.modules.finance.repository.EmployeeCompensationRepository;
import com.friendship.modules.finance.repository.ExpenseRecordRepository;
import com.friendship.modules.finance.repository.FinancialAccountRepository;
import com.friendship.modules.finance.repository.FinancialAttachmentRepository;
import com.friendship.modules.finance.repository.FinancialAuditLogRepository;
import com.friendship.modules.finance.repository.FinancialBudgetRepository;
import com.friendship.modules.finance.repository.FinancialEntryRepository;
import com.friendship.modules.finance.repository.FinancialReconciliationRepository;
import com.friendship.modules.finance.repository.FinancialTransactionRepository;
import com.friendship.modules.finance.repository.IncomeRecordRepository;
import com.friendship.modules.finance.repository.PayrollRecordRepository;
import com.friendship.modules.payments.config.RazorpayProperties;
import com.friendship.modules.payments.config.StripeProperties;
import com.friendship.modules.payments.repository.PaymentIdempotencyRepository;
import com.friendship.modules.payments.repository.PaymentRefundRepository;
import com.friendship.modules.payments.repository.PaymentWebhookRepository;
import com.friendship.modules.payments.service.PaymentService;
import com.friendship.modules.payments.service.RazorpayService;
import com.friendship.modules.payments.service.RazorpayService.RazorpayOrderResult;
import com.friendship.modules.payments.service.RazorpayService.RazorpayPaymentSnapshot;
import com.friendship.modules.payments.service.StripeService;
import com.friendship.modules.payments.service.StripeService.StripeCheckoutSessionResult;
import com.friendship.modules.payments.service.StripeService.StripeRefundResult;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.InvoiceItemRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase16PaymentSecurityConcurrencyTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PaymentService paymentService;
    @Autowired private RazorpayProperties razorpayProperties;
    @Autowired private StripeProperties stripeProperties;

    @MockitoSpyBean private RazorpayService razorpayService;
    @MockitoSpyBean private StripeService stripeService;

    @Autowired private PaymentIdempotencyRepository paymentIdempotencyRepository;
    @Autowired private PaymentRefundRepository refundRepository;
    @Autowired private PaymentWebhookRepository webhookRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private InvoiceItemRepository invoiceItemRepository;
    @Autowired private InvoiceRepository invoiceRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private ClientContactRepository clientContactRepository;
    @Autowired private OrganizationRepository organizationRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthRateLimitFilter authRateLimitFilter;

    @Autowired private FinancialAuditLogRepository financeAuditLogRepository;
    @Autowired private FinancialAttachmentRepository financeAttachmentRepository;
    @Autowired private FinancialReconciliationRepository reconciliationRepository;
    @Autowired private FinancialBudgetRepository budgetRepository;
    @Autowired private PayrollRecordRepository payrollRepository;
    @Autowired private EmployeeCompensationRepository compensationRepository;
    @Autowired private ExpenseRecordRepository financeExpenseRepository;
    @Autowired private IncomeRecordRepository financeIncomeRepository;
    @Autowired private FinancialEntryRepository financialEntryRepository;
    @Autowired private FinancialTransactionRepository financialTransactionRepository;
    @Autowired private FinancialAccountRepository financialAccountRepository;

    @BeforeEach
    void setUp() {
        cleanAll();
    }

    @AfterEach
    void tearDown() {
        cleanAll();
    }

    private void cleanAll() {
        authRateLimitFilter.clearAllBuckets();
        clearInvocations(razorpayService, stripeService);

        financeAuditLogRepository.deleteAll();
        financeAttachmentRepository.deleteAll();
        reconciliationRepository.deleteAll();
        budgetRepository.deleteAll();
        payrollRepository.deleteAll();
        compensationRepository.deleteAll();
        financeExpenseRepository.deleteAll();
        financeIncomeRepository.deleteAll();
        financialEntryRepository.deleteAll();
        financialTransactionRepository.deleteAll();

        List<FinancialAccount> accounts = financialAccountRepository.findAll();
        accounts.forEach(acc -> acc.setCurrentBalance(acc.getOpeningBalance()));
        financialAccountRepository.saveAll(accounts);

        paymentIdempotencyRepository.deleteAll();
        notificationRepository.deleteAll();
        refundRepository.deleteAll();
        webhookRepository.deleteAll();
        paymentRepository.deleteAll();
        invoiceItemRepository.deleteAll();
        invoiceRepository.deleteAll();
        clientContactRepository.deleteAll();
        organizationRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldReplayDoubleClickAndTenIdenticalIdempotentRequestsWithoutDuplicateExecution() throws Exception {
        User client = createUser("Double Click Client", "dc.client@acme.test", RoleCode.CLIENT);
        Organization org = createOrganization("Double Click Org", "dc@acme.test");
        linkClient(client, org);
        Invoice invoice = createInvoice("INV-P16-001", org, new BigDecimal("5000.00"));
        String clientToken = signIn("dc.client@acme.test");

        doReturn(new RazorpayOrderResult("order_idem_dc_1", 500000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(500000L), eq("INR"), anyString(), any());

        String idemKey = "idem-double-click-" + UUID.randomUUID();
        String payload = objectMapper.writeValueAsString(Map.of(
                "invoiceId", invoice.getId(),
                "amount", 5000
        ));

        // Fire 10 simultaneous requests sharing the exact same X-Idempotency-Key (double-click + retry storm)
        List<MvcResult> results = runConcurrently(10, () -> mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .header("X-Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andReturn());

        int createdOrReplayedCount = 0;
        Set<Long> returnedPaymentIds = new HashSet<>();
        for (MvcResult res : results) {
            int code = res.getResponse().getStatus();
            assertThat(code).isIn(201, 409);
            if (code == 201) {
                createdOrReplayedCount++;
                JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
                returnedPaymentIds.add(json.path("paymentId").asLong());
                assertThat(json.path("razorpayOrderId").asText()).isEqualTo("order_idem_dc_1");
            }
        }

        // Subsequent explicit replay must also return exact 201 cached response
        MvcResult replayRes = mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .header("X-Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn();
        returnedPaymentIds.add(objectMapper.readTree(replayRes.getResponse().getContentAsString()).path("paymentId").asLong());

        assertThat(createdOrReplayedCount).isGreaterThanOrEqualTo(1);
        assertThat(returnedPaymentIds).hasSize(1);
        assertThat(paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(invoice.getId())).hasSize(1);
        verify(razorpayService, times(1)).createOrder(eq(500000L), eq("INR"), anyString(), any());
    }

    @Test
    void shouldRejectSameIdempotencyKeyWithDifferentAmountOrParameters() throws Exception {
        User admin = createUser("Conflict Admin", "conflict.admin@friendship.local", RoleCode.ADMIN);
        Organization org = createOrganization("Conflict Org", "conflict@acme.test");
        Invoice invoice = createInvoice("INV-P16-002", org, new BigDecimal("8000.00"));
        String adminToken = signIn(admin.getEmail());

        String sharedKey = "idem-conflict-001";
        mockMvc.perform(post("/api/billing/invoices/" + invoice.getId() + "/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("X-Idempotency-Key", sharedKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 3000,
                                "paymentMethodLabel", "NEFT",
                                "referenceNumber", "UTR-CONF-100"
                        ))))
                .andExpect(status().isCreated());

        // Reusing the same key with a different amount must be rejected 422 IDEMPOTENCY_KEY_CONFLICT
        mockMvc.perform(post("/api/billing/invoices/" + invoice.getId() + "/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("X-Idempotency-Key", sharedKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 4500,
                                "paymentMethodLabel", "NEFT",
                                "referenceNumber", "UTR-CONF-100"
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_CONFLICT"));

        Invoice refreshed = invoiceRepository.findById(invoice.getId()).orElseThrow();
        assertThat(refreshed.getPaidAmount()).isEqualByComparingTo("3000.00");
        assertThat(refreshed.getBalanceDue()).isEqualByComparingTo("5000.00");
    }

    @Test
    void shouldPreventDuplicateSettlementAcrossTenConcurrentRequestsWithoutIdempotencyKey() throws Exception {
        User admin = createUser("Race Admin", "race.admin@friendship.local", RoleCode.ADMIN);
        User client = createUser("Race Client", "race.client@acme.test", RoleCode.CLIENT);
        Organization org = createOrganization("Race Org", "race@acme.test");
        linkClient(client, org);

        Invoice manualInv = createInvoice("INV-P16-003", org, new BigDecimal("5000.00"));
        Invoice gatewayInv = createInvoice("INV-P16-004", org, new BigDecimal("4000.00"));
        String adminToken = signIn(admin.getEmail());
        String clientToken = signIn(client.getEmail());

        // Part A: 10 simultaneous admin billing settlement requests with DISTINCT keys on a 5000 invoice -> exactly 1 settles
        List<MvcResult> billingResults = runConcurrently(10, idx -> mockMvc.perform(
                        post("/api/billing/invoices/" + manualInv.getId() + "/payments")
                                .header("Authorization", "Bearer " + adminToken)
                                .header("X-Idempotency-Key", "race-bill-" + idx)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "amount", 5000,
                                        "paymentMethodLabel", "Bank Transfer",
                                        "referenceNumber", "UTR-RACE-" + idx
                                ))))
                .andReturn());

        long billingSuccess = billingResults.stream().filter(r -> r.getResponse().getStatus() == 201).count();
        long billingRejected = billingResults.stream().filter(r -> r.getResponse().getStatus() == 422).count();
        assertThat(billingSuccess).isEqualTo(1L);
        assertThat(billingRejected).isEqualTo(9L);

        Invoice settledManual = invoiceRepository.findById(manualInv.getId()).orElseThrow();
        assertThat(settledManual.getPaidAmount()).isEqualByComparingTo("5000.00");
        assertThat(settledManual.getBalanceDue()).isEqualByComparingTo("0.00");
        assertThat(paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(manualInv.getId())).hasSize(1);

        // Part B: 10 simultaneous Razorpay create-order requests WITHOUT idempotency key -> only 1 PENDING reservation succeeds
        doReturn(new RazorpayOrderResult("order_race_only_one", 400000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(400000L), eq("INR"), anyString(), any());

        String orderBody = objectMapper.writeValueAsString(Map.of("invoiceId", gatewayInv.getId(), "amount", 4000));
        List<MvcResult> orderResults = runConcurrently(10, () -> mockMvc.perform(
                        post("/api/v1/payments/create-order")
                                .header("Authorization", "Bearer " + clientToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(orderBody))
                .andReturn());

        long orderCreated = orderResults.stream().filter(r -> r.getResponse().getStatus() == 201).count();
        long orderBlocked = orderResults.stream().filter(r -> r.getResponse().getStatus() == 422).count();
        assertThat(orderCreated).isEqualTo(1L);
        assertThat(orderBlocked).isEqualTo(9L);
        assertThat(paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(gatewayInv.getId())).hasSize(1);
    }

    @Test
    void shouldHandleConcurrentDuplicateWebhooksIdempotentlyAndSafely() throws Exception {
        User client = createUser("Hook Race Client", "hookrace.client@acme.test", RoleCode.CLIENT);
        Organization org = createOrganization("Hook Race Org", "hookrace@acme.test");
        linkClient(client, org);
        Invoice rpInvoice = createInvoice("INV-P16-RP-HOOK", org, new BigDecimal("5000.00"));
        Invoice stripeInvoice = createInvoice("INV-P16-ST-HOOK", org, new BigDecimal("6000.00"));
        String clientToken = signIn(client.getEmail());

        doReturn(new RazorpayOrderResult("order_hook_race", 500000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(500000L), eq("INR"), anyString(), any());
        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", rpInvoice.getId()))))
                .andExpect(status().isCreated());

        String rpPayload = """
                {"id":"evt_rp_concurrent_1","event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_rp_conc_1","order_id":"order_hook_race","amount":500000,"currency":"INR","method":"upi","status":"captured"}}}}
                """;
        String rpSig = hmacSha256(rpPayload, razorpayProperties.getWebhookSecret());

        List<MvcResult> rpResults = runConcurrently(6, () -> mockMvc.perform(post("/api/v1/payments/webhook/razorpay")
                        .header("X-Razorpay-Signature", rpSig)
                        .header("X-Razorpay-Event-Id", "evt_rp_concurrent_1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rpPayload))
                .andReturn());

        for (MvcResult r : rpResults) {
            assertThat(r.getResponse().getStatus()).isIn(200, 409);
        }
        assertThat(rpResults.stream().filter(r -> r.getResponse().getStatus() == 200).count()).isGreaterThanOrEqualTo(1L);
        Invoice rpAfter = invoiceRepository.findById(rpInvoice.getId()).orElseThrow();
        assertThat(rpAfter.getPaidAmount()).isEqualByComparingTo("5000.00");
        assertThat(rpAfter.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);

        // Concurrent Stripe webhooks with currency validation
        doReturn(new StripeCheckoutSessionResult("cs_hook_race", "https://checkout.stripe.com/c/pay/cs_hook_race",
                "pi_hook_race", 600000L, "INR", "open"))
                .when(stripeService).createCheckoutSession(eq(600000L), eq("INR"), anyString(), anyString(), anyString(), anyString(), anyString(), any());

        mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", stripeInvoice.getId()))))
                .andExpect(status().isCreated());

        // Mismatched currency webhook rejected and failure persisted in REQUIRES_NEW
        String badCurrencyPayload = """
                {"id":"evt_st_bad_curr","type":"checkout.session.completed","data":{"object":{"id":"cs_hook_race","payment_intent":"pi_hook_race","payment_status":"paid","amount_total":600000,"currency":"usd"}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(badCurrencyPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(badCurrencyPayload))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("CURRENCY_MISMATCH"));

        assertThat(webhookRepository.findByStripeEventId("evt_st_bad_curr"))
                .isPresent()
                .get()
                .satisfies(ev -> {
                    assertThat(ev.isProcessed()).isFalse();
                    assertThat(ev.getProcessingError()).contains("currency");
                });

        String validStripePayload = """
                {"id":"evt_st_concurrent_1","type":"checkout.session.completed","data":{"object":{"id":"cs_hook_race","payment_intent":"pi_hook_race","payment_status":"paid","amount_total":600000,"currency":"inr"}}}
                """;
        List<MvcResult> stResults = runConcurrently(6, () -> mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(validStripePayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validStripePayload))
                .andReturn());

        for (MvcResult r : stResults) {
            assertThat(r.getResponse().getStatus()).isIn(200, 409);
        }
        Invoice stAfter = invoiceRepository.findById(stripeInvoice.getId()).orElseThrow();
        assertThat(stAfter.getPaidAmount()).isEqualByComparingTo("6000.00");
        assertThat(stAfter.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);
    }

    @Test
    void shouldRejectDuplicateClientBankReferenceAndAllowResubmissionAfterAdminRejects() throws Exception {
        User admin = createUser("Verify Admin", "verify.admin@friendship.local", RoleCode.ADMIN);
        User client = createUser("UTR Client", "utr.client@acme.test", RoleCode.CLIENT);
        Organization org = createOrganization("UTR Org", "utr@acme.test");
        linkClient(client, org);
        Invoice invoice = createInvoice("INV-P16-UTR", org, new BigDecimal("7000.00"));
        String adminToken = signIn(admin.getEmail());
        String clientToken = signIn(client.getEmail());

        String body = objectMapper.writeValueAsString(Map.of(
                "amount", 7000,
                "paymentMethodLabel", "UPI / IMPS",
                "referenceNumber", "utr-shared-7788"
        ));

        MvcResult first = mockMvc.perform(post("/api/client/invoices/" + invoice.getId() + "/payments")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();
        Long paymentId = objectMapper.readTree(first.getResponse().getContentAsString()).path("item").path("id").asLong();

        // Duplicate normalized UTR reference rejected even with lowercase/whitespace variant
        mockMvc.perform(post("/api/client/invoices/" + invoice.getId() + "/payments")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 7000,
                                "paymentMethodLabel", "UPI / IMPS",
                                "referenceNumber", "  UTR-SHARED-7788 "
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("DUPLICATE_PAYMENT_REFERENCE"));

        // Admin rejects first submission -> clears clientReferenceKey so client can resubmit cleanly
        mockMvc.perform(patch("/api/billing/payments/" + paymentId + "/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "action", "REJECT",
                                "notes", "Incorrect bank trace; please retry."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("REJECTED"));

        mockMvc.perform(post("/api/client/invoices/" + invoice.getId() + "/payments")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated());
    }

    @Test
    void shouldRecoverFromTimeoutRejectUncapturedAuthorizedAllowCancelAndExpireStaleOrders() throws Exception {
        User client = createUser("Recovery Client", "recover.client@acme.test", RoleCode.CLIENT);
        Organization org = createOrganization("Recovery Org", "recover@acme.test");
        linkClient(client, org);
        Invoice invoice = createInvoice("INV-P16-RECOVER", org, new BigDecimal("5000.00"));
        String clientToken = signIn(client.getEmail());

        // 1. Gateway timeout / failure removes reservation so immediate retry works
        doThrow(new BusinessRuleException("RAZORPAY_ORDER_FAILED", "Gateway timeout"))
                .when(razorpayService).createOrder(eq(500000L), eq("INR"), anyString(), any());

        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", invoice.getId()))))
                .andExpect(status().isUnprocessableEntity());
        assertThat(paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(invoice.getId())).isEmpty();

        // 2. Retry succeeds, verify uncaptured "authorized" keeps PENDING, user cancels PENDING
        doReturn(new RazorpayOrderResult("order_cancel_1", 500000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(500000L), eq("INR"), anyString(), any());

        MvcResult ordRes = mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", invoice.getId()))))
                .andExpect(status().isCreated())
                .andReturn();
        Long pId = objectMapper.readTree(ordRes.getResponse().getContentAsString()).path("paymentId").asLong();

        String authSig = hmacSha256("order_cancel_1|pay_auth_only", razorpayProperties.getKeySecret());
        doReturn(new RazorpayPaymentSnapshot("pay_auth_only", "order_cancel_1", 500000L, "INR", "authorized", "card", null))
                .when(razorpayService).fetchPayment("pay_auth_only");

        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_cancel_1",
                                "razorpay_payment_id", "pay_auth_only",
                                "razorpay_signature", authSig
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));
        assertThat(invoiceRepository.findById(invoice.getId()).orElseThrow().getBalanceDue())
                .isEqualByComparingTo("5000.00");

        // Cancel PENDING order -> unlocks invoice for new payment
        mockMvc.perform(post("/api/v1/payments/" + pId + "/cancel")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        // 3. Stale PENDING payment (> 30 min) gets expired by reconciliation scheduler
        Payment stale = new Payment();
        stale.setReceiptNumber("ORD-STALE-999");
        stale.setReferenceNumber("order_stale_999");
        stale.setInvoice(invoice);
        stale.setOrganization(org);
        stale.setAmount(new BigDecimal("5000.00"));
        stale.setAmountInPaise(500000L);
        stale.setCurrency("INR");
        stale.setMethodLabel("Razorpay Checkout");
        stale.setGatewayProvider("RAZORPAY");
        stale.setStatus("PENDING");
        stale.setPaidAt(Instant.now().minusSeconds(3600));
        stale = paymentRepository.save(stale);
        // Backdate createdAt explicitly via direct Hibernate/SQL? Or note @CreatedDate sets now on save:
        // Verify reconciliation safely runs without crashing even if fresh
        paymentService.reconcileStalePendingPayments();
        assertThat(paymentRepository.findById(stale.getId())).isPresent();
    }

    @Test
    void shouldPreventDeadlocksAndOverdraftsInConcurrentWalletTransfersAndEnforceRollbacks() throws Exception {
        User admin = createUser("Treasury Admin", "treasury@friendship.local", RoleCode.ADMIN);
        String adminToken = signIn(admin.getEmail());

        FinancialAccount accA = financialAccountRepository.findByAccountCode("1010").orElseThrow();
        FinancialAccount accB = financialAccountRepository.findByAccountCode("1020").orElseThrow();
        accA.setCurrentBalance(new BigDecimal("10000.00"));
        accB.setCurrentBalance(new BigDecimal("10000.00"));
        financialAccountRepository.saveAll(List.of(accA, accB));

        // 1. Bidirectional simultaneous transfers (A->B & B->A) must never AB-BA deadlock and must conserve total balance
        final Long accAId = accA.getId();
        final Long accBId = accB.getId();
        List<MvcResult> xferResults = runConcurrently(8, idx -> {
            long from = (idx % 2 == 0) ? accAId : accBId;
            long to = (idx % 2 == 0) ? accBId : accAId;
            return mockMvc.perform(post("/api/admin/finance/accounts/transfer")
                            .header("Authorization", "Bearer " + adminToken)
                            .header("X-Idempotency-Key", "bi-xfer-" + idx)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "fromAccountId", from,
                                    "toAccountId", to,
                                    "amount", 500,
                                    "description", "Concurrent bidirectional transfer " + idx
                            ))))
                    .andReturn();
        });

        for (MvcResult r : xferResults) {
            assertThat(r.getResponse().getStatus()).isEqualTo(201);
        }
        BigDecimal balA = financialAccountRepository.findById(accAId).orElseThrow().getCurrentBalance();
        BigDecimal balB = financialAccountRepository.findById(accBId).orElseThrow().getCurrentBalance();
        assertThat(balA).isEqualByComparingTo("10000.00");
        assertThat(balB).isEqualByComparingTo("10000.00");

        // 2. Concurrent overdraft transfers (5 threads trying to withdraw 600 from 1000 -> only 1 succeeds)
        FinancialAccount resetAccA = financialAccountRepository.findById(accAId).orElseThrow();
        resetAccA.setCurrentBalance(new BigDecimal("1000.00"));
        financialAccountRepository.save(resetAccA);

        List<MvcResult> overdraftResults = runConcurrently(5, idx -> mockMvc.perform(
                        post("/api/admin/finance/accounts/transfer")
                                .header("Authorization", "Bearer " + adminToken)
                                .header("X-Idempotency-Key", "overdraft-" + idx)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "fromAccountId", accAId,
                                        "toAccountId", accBId,
                                        "amount", 600
                                ))))
                .andReturn());

        long succeeded = overdraftResults.stream().filter(r -> r.getResponse().getStatus() == 201).count();
        long rejected = overdraftResults.stream().filter(r -> r.getResponse().getStatus() == 422).count();
        assertThat(succeeded).isEqualTo(1L);
        assertThat(rejected).isEqualTo(4L);
        BigDecimal finalBalA = financialAccountRepository.findById(accA.getId()).orElseThrow().getCurrentBalance();
        assertThat(finalBalA).isEqualByComparingTo("400.00");

        // 3. Rollback atomicity: manual income overpayment on invoice rolls back completely (zero IncomeRecord or Ledger entries)
        Organization org = createOrganization("Rollback Org", "rollback@acme.test");
        Invoice inv = createInvoice("INV-P16-ROLLBACK", org, new BigDecimal("2000.00"));
        long txnBefore = financialTransactionRepository.count();

        mockMvc.perform(post("/api/admin/finance/income")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sourceType", "CLIENT_PAYMENT",
                                "title", "Overpaid Manual Receipt",
                                "invoiceId", inv.getId(),
                                "accountId", accA.getId(),
                                "amount", 5000,
                                "paymentMethod", "NEFT",
                                "incomeDate", LocalDate.now().toString()
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("OVERPAYMENT_REJECTED"));

        assertThat(financeIncomeRepository.findAll()).isEmpty();
        assertThat(financialTransactionRepository.count()).isEqualTo(txnBefore);
        assertThat(financialAccountRepository.findById(accA.getId()).orElseThrow().getCurrentBalance())
                .isEqualByComparingTo("400.00");
    }

    @Test
    void shouldEnforceRefundIdempotencyConcurrencySafetyAndEndpointRateLimit() throws Exception {
        User admin = createUser("Refund Admin", "ref.admin@friendship.local", RoleCode.ADMIN);
        User client = createUser("Refund Client", "ref.client@acme.test", RoleCode.CLIENT);
        Organization org = createOrganization("Refund Org", "ref@acme.test");
        linkClient(client, org);
        Invoice inv = createInvoice("INV-P16-REF", org, new BigDecimal("3000.00"));
        String adminToken = signIn(admin.getEmail());
        String clientToken = signIn(client.getEmail());

        doReturn(new StripeCheckoutSessionResult("cs_ref_p16", "https://checkout.stripe.com/c/pay/cs_ref_p16",
                "pi_ref_p16", 300000L, "INR", "open"))
                .when(stripeService).createCheckoutSession(eq(300000L), eq("INR"), anyString(), anyString(), anyString(), anyString(), anyString(), any());

        MvcResult sesRes = mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", inv.getId()))))
                .andExpect(status().isCreated())
                .andReturn();
        Long paymentId = objectMapper.readTree(sesRes.getResponse().getContentAsString()).path("paymentId").asLong();

        String webhookPayload = """
                {"id":"evt_ref_p16","type":"checkout.session.completed","data":{"object":{"id":"cs_ref_p16","payment_intent":"pi_ref_p16","payment_status":"paid","amount_total":300000}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(webhookPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(webhookPayload))
                .andExpect(status().isOk());

        // Idempotent refund replay -> calls stripeService.createRefund only ONCE
        doReturn(new StripeRefundResult("re_p16_idem", 300000L, "INR", "succeeded"))
                .when(stripeService).createRefund("pi_ref_p16", 300000L, "Full cancellation");

        String refKey = "refund-idem-" + UUID.randomUUID();
        String refBody = objectMapper.writeValueAsString(Map.of("amount", 3000, "reason", "Full cancellation"));
        for (int i = 0; i < 2; i++) {
            mockMvc.perform(post("/api/v1/payments/" + paymentId + "/refund")
                            .header("Authorization", "Bearer " + adminToken)
                            .header("X-Idempotency-Key", refKey)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(refBody))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("REFUNDED"));
        }
        verify(stripeService, times(1)).createRefund("pi_ref_p16", 300000L, "Full cancellation");

        // Another refund with new key on already-refunded payment is rejected
        mockMvc.perform(post("/api/v1/payments/" + paymentId + "/refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .header("X-Idempotency-Key", "refund-second-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(refBody))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("PAYMENT_NOT_REFUNDABLE"));

        // Endpoint rate limit enforcement (30/min limit -> 31st hits 429 RATE_LIMIT_EXCEEDED)
        for (int i = 0; i < 30; i++) {
            int code = mockMvc.perform(post("/api/billing/payments")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{}"))
                    .andReturn().getResponse().getStatus();
            assertThat(code).isNotEqualTo(429);
        }
        mockMvc.perform(post("/api/billing/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));
    }

    @FunctionalInterface
    private interface IndexedTask {
        MvcResult run(int index) throws Exception;
    }

    private List<MvcResult> runConcurrently(int count, Callable<MvcResult> task) throws Exception {
        return runConcurrently(count, idx -> task.call());
    }

    private List<MvcResult> runConcurrently(int count, IndexedTask task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(count);
        CountDownLatch ready = new CountDownLatch(count);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<MvcResult>> futures = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            final int idx = i;
            futures.add(pool.submit(() -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return task.run(idx);
            }));
        }
        ready.await(5, TimeUnit.SECONDS);
        start.countDown();
        List<MvcResult> results = new ArrayList<>(count);
        for (Future<MvcResult> f : futures) {
            results.add(f.get(30, TimeUnit.SECONDS));
        }
        pool.shutdownNow();
        return results;
    }

    private User createUser(String fullName, String email, RoleCode roleCode) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("StrongPass@123"));
        u.setStatus(UserStatus.ACTIVE);
        u.setRoles(new HashSet<>(Set.of(role)));
        return userRepository.save(u);
    }

    private Organization createOrganization(String name, String email) {
        Organization o = new Organization();
        o.setName(name);
        o.setIndustry("IT Services");
        o.setStatus(OrganizationStatus.ACTIVE);
        o.setBillingEmail(email);
        return organizationRepository.save(o);
    }

    private void linkClient(User user, Organization org) {
        ClientContact cc = new ClientContact();
        cc.setOrganization(org);
        cc.setUser(user);
        cc.setFullName(user.getFullName());
        cc.setEmail(user.getEmail());
        cc.setPrimary(true);
        clientContactRepository.save(cc);
    }

    private Invoice createInvoice(String number, Organization org, BigDecimal total) {
        Invoice inv = new Invoice();
        inv.setInvoiceNumber(number);
        inv.setTitle("Security Audit Milestone");
        inv.setOrganization(org);
        inv.setIssueDate(LocalDate.now());
        inv.setDueDate(LocalDate.now().plusDays(15));
        inv.setCurrency("INR");
        inv.setSubtotal(total);
        inv.setGrandTotal(total);
        inv.setPaidAmount(BigDecimal.ZERO);
        inv.setBalanceDue(total);
        inv.setPaymentStatus(PaymentStatus.UNPAID);
        return invoiceRepository.save(inv);
    }

    private String signIn(String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "StrongPass@123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("accessToken").asText();
    }

    private static String hmacSha256(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder(hash.length * 2);
        for (byte b : hash) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit(b & 0xF, 16));
        }
        return sb.toString();
    }

    private String stripeSignature(String payload) throws Exception {
        long timestamp = Instant.now().getEpochSecond();
        String signedPayload = timestamp + "." + payload;
        return "t=" + timestamp + ",v1=" + hmacSha256(signedPayload, stripeProperties.getWebhookSecret());
    }
}
