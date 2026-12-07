package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.ClientContact;
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.modules.payments.config.RazorpayProperties;
import com.friendship.modules.payments.repository.PaymentRefundRepository;
import com.friendship.modules.payments.repository.PaymentWebhookRepository;
import com.friendship.modules.payments.service.RazorpayService;
import com.friendship.modules.payments.service.RazorpayService.RazorpayOrderResult;
import com.friendship.modules.payments.service.RazorpayService.RazorpayPaymentSnapshot;
import com.friendship.modules.payments.service.RazorpayService.RazorpayRefundResult;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ContactRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.CrmActivityRepository;
import com.friendship.repository.DeliverableApprovalRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.EnquiryRepository;
import com.friendship.repository.InvoiceItemRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.LeadRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OpportunityStageHistoryRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.SupportTicketRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskCommentRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.TicketMessageRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase9RazorpayPaymentGatewayTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RazorpayProperties razorpayProperties;

    @MockitoSpyBean
    private RazorpayService razorpayService;

    @Autowired
    private PaymentRefundRepository refundRepository;

    @Autowired
    private PaymentWebhookRepository webhookRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private InvoiceItemRepository invoiceItemRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private TicketMessageRepository ticketMessageRepository;

    @Autowired
    private SupportTicketRepository supportTicketRepository;

    @Autowired
    private DeliverableApprovalRepository approvalRepository;

    @Autowired
    private TaskActivityRepository taskActivityRepository;

    @Autowired
    private TaskCommentRepository taskCommentRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private DocumentRecordRepository documentRepository;

    @Autowired
    private ProjectActivityRepository projectActivityRepository;

    @Autowired
    private MilestoneRepository milestoneRepository;

    @Autowired
    private ProjectMemberRepository projectMemberRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private LeaveRequestRepository leaveRequestRepository;

    @Autowired
    private AttendanceRecordRepository attendanceRecordRepository;

    @Autowired
    private EmployeeProfileRepository employeeProfileRepository;

    @Autowired
    private OpportunityStageHistoryRepository opportunityStageHistoryRepository;

    @Autowired
    private OpportunityRepository opportunityRepository;

    @Autowired
    private CrmActivityRepository crmActivityRepository;

    @Autowired
    private LeadRepository leadRepository;

    @Autowired
    private ContactRepository contactRepository;

    @Autowired
    private QuotationVersionRepository quotationVersionRepository;

    @Autowired
    private QuotationRepository quotationRepository;

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private EnquiryRepository enquiryRepository;

    @Autowired
    private ClientContactRepository clientContactRepository;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthRateLimitFilter authRateLimitFilter;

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
        notificationRepository.deleteAll();
        ticketMessageRepository.deleteAll();
        supportTicketRepository.deleteAll();
        refundRepository.deleteAll();
        webhookRepository.deleteAll();
        paymentRepository.deleteAll();
        invoiceItemRepository.deleteAll();
        invoiceRepository.deleteAll();
        approvalRepository.deleteAll();
        taskActivityRepository.deleteAll();
        taskCommentRepository.deleteAll();
        taskRepository.deleteAll();
        documentRepository.deleteAll();
        projectActivityRepository.deleteAll();
        milestoneRepository.deleteAll();
        projectMemberRepository.deleteAll();
        projectRepository.deleteAll();
        leaveRequestRepository.deleteAll();
        attendanceRecordRepository.deleteAll();
        employeeProfileRepository.deleteAll();
        opportunityStageHistoryRepository.deleteAll();
        opportunityRepository.deleteAll();
        crmActivityRepository.deleteAll();
        quotationVersionRepository.deleteAll();
        quotationRepository.deleteAll();
        contractRepository.deleteAll();
        leadRepository.deleteAll();
        contactRepository.deleteAll();
        clientContactRepository.deleteAll();
        organizationRepository.deleteAll();
        enquiryRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldHandleFullPartialMultiplePaymentsSignatureVerificationAndDuplicateProtection() throws Exception {
        createUser("Billing Admin", "rzp.admin@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        User clientUser = createUser("Client Payer", "rzp.client@acme.test", "StrongPass@123", RoleCode.CLIENT);
        User otherClient = createUser("Other Client", "rzp.other@beta.test", "StrongPass@123", RoleCode.CLIENT);

        Organization org = createOrganization("Acme Corp", "accounts@acme.test");
        Organization otherOrg = createOrganization("Beta Corp", "accounts@beta.test");
        linkClient(clientUser, org);
        linkClient(otherClient, otherOrg);

        Invoice invoice = createInvoice("INV-2026-R001", org, new BigDecimal("10000.00"));
        String adminToken = signIn("rzp.admin@friendship.test", "StrongPass@123");
        String clientToken = signIn("rzp.client@acme.test", "StrongPass@123");
        String otherToken = signIn("rzp.other@beta.test", "StrongPass@123");

        // Scenario 10: Unauthorized customer cannot create order for another org's invoice
        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceId", invoice.getId(),
                                "amount", 5000
                        ))))
                .andExpect(status().isForbidden());

        // Scenario: Currency mismatch rejected
        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceId", invoice.getId(),
                                "amount", 4000,
                                "currency", "USD"
                        ))))
                .andExpect(status().isUnprocessableEntity());

        // Scenario 14 (Part 1): Partial invoice payment -> 4000.00 INR = 400000 paise
        doReturn(new RazorpayOrderResult("order_rzp_101", 400000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(400000L), eq("INR"), anyString(), any());

        MvcResult order1Res = mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceId", invoice.getId(),
                                "amount", 4000
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.razorpayOrderId").value("order_rzp_101"))
                .andExpect(jsonPath("$.razorpayKeyId").value("rzp_test_dummy_key_id"))
                .andExpect(jsonPath("$.amountInPaise").value(400000))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        Long payment1Id = objectMapper.readTree(order1Res.getResponse().getContentAsString())
                .path("paymentId").asLong();

        // Scenario 4: Invalid signature must fail & leave invoice unpaid
        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_rzp_101",
                                "razorpay_payment_id", "pay_rzp_101",
                                "razorpay_signature", "tampered_bad_signature"
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_PAYMENT_SIGNATURE"));

        assertThat(invoiceRepository.findById(invoice.getId()).orElseThrow().getPaidAmount())
                .isEqualByComparingTo("0.00");

        // Scenario 1 & 7: Real HMAC signature verify + duplicate verify protection
        String validSig1 = hmacSha256("order_rzp_101|pay_rzp_101", razorpayProperties.getKeySecret());
        doReturn(new RazorpayPaymentSnapshot("pay_rzp_101", "order_rzp_101", 400000L, "INR", "captured", "upi", null))
                .when(razorpayService).fetchPayment("pay_rzp_101");

        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_rzp_101",
                                "razorpay_payment_id", "pay_rzp_101",
                                "razorpay_signature", validSig1
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SETTLED"))
                .andExpect(jsonPath("$.signatureVerified").value(true))
                .andExpect(jsonPath("$.razorpayPaymentId").value("pay_rzp_101"));

        // Duplicate verify call returns settled idempotently without double counting
        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_rzp_101",
                                "razorpay_payment_id", "pay_rzp_101",
                                "razorpay_signature", validSig1
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SETTLED"));

        Invoice afterFirstPay = invoiceRepository.findById(invoice.getId()).orElseThrow();
        assertThat(afterFirstPay.getPaidAmount()).isEqualByComparingTo("4000.00");
        assertThat(afterFirstPay.getBalanceDue()).isEqualByComparingTo("6000.00");
        assertThat(afterFirstPay.getPaymentStatus()).isEqualTo(PaymentStatus.PARTIALLY_PAID);

        // Scenario 14 (Part 2): Second payment defaults to server-computed remaining balance (6000.00)
        doReturn(new RazorpayOrderResult("order_rzp_102", 600000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(600000L), eq("INR"), anyString(), any());

        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", invoice.getId()))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amountInPaise").value(600000));

        String validSig2 = hmacSha256("order_rzp_102|pay_rzp_102", razorpayProperties.getKeySecret());
        doReturn(new RazorpayPaymentSnapshot("pay_rzp_102", "order_rzp_102", 600000L, "INR", "captured", "card", null))
                .when(razorpayService).fetchPayment("pay_rzp_102");

        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_rzp_102",
                                "razorpay_payment_id", "pay_rzp_102",
                                "razorpay_signature", validSig2
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SETTLED"));

        Invoice fullySettled = invoiceRepository.findById(invoice.getId()).orElseThrow();
        assertThat(fullySettled.getPaidAmount()).isEqualByComparingTo("10000.00");
        assertThat(fullySettled.getBalanceDue()).isEqualByComparingTo("0.00");
        assertThat(fullySettled.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);

        // Status & History APIs enforce ownership and return both records
        mockMvc.perform(get("/api/v1/payments/" + payment1Id + "/status")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/payments/" + payment1Id + "/status")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.razorpayOrderId").value("order_rzp_101"));

        mockMvc.perform(get("/api/v1/payments/history/" + invoice.getId())
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        // Scenario 11, 12, 13: Refund RBAC + Partial Refund + Full Refund
        mockMvc.perform(post("/api/v1/payments/" + payment1Id + "/refund")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 1000))))
                .andExpect(status().isForbidden());

        doReturn(new RazorpayRefundResult("rfnd_101_a", 150000L, "INR", "processed"))
                .when(razorpayService).createRefund("pay_rzp_101", 150000L, "Partial milestone adjustment");

        mockMvc.perform(post("/api/v1/payments/" + payment1Id + "/refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 1500,
                                "reason", "Partial milestone adjustment"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PARTIALLY_REFUNDED"))
                .andExpect(jsonPath("$.refundedAmount").value(1500.00));

        Invoice afterPartialRefund = invoiceRepository.findById(invoice.getId()).orElseThrow();
        assertThat(afterPartialRefund.getPaidAmount()).isEqualByComparingTo("8500.00");
        assertThat(afterPartialRefund.getBalanceDue()).isEqualByComparingTo("1500.00");
        assertThat(afterPartialRefund.getPaymentStatus()).isEqualTo(PaymentStatus.PARTIALLY_PAID);

        // Over-refund rejected
        mockMvc.perform(post("/api/v1/payments/" + payment1Id + "/refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 3000))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("REFUND_EXCEEDS_BALANCE"));

        // Full remaining refund on payment1
        doReturn(new RazorpayRefundResult("rfnd_101_b", 250000L, "INR", "processed"))
                .when(razorpayService).createRefund("pay_rzp_101", 250000L, null);

        mockMvc.perform(post("/api/v1/payments/" + payment1Id + "/refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REFUNDED"))
                .andExpect(jsonPath("$.refundedAmount").value(4000.00));

        // Admin summary & CSV export
        mockMvc.perform(get("/api/v1/payments/admin/summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.successfulCount").value(1))
                .andExpect(jsonPath("$.totalRefunded").value(4000.00));

        MvcResult csvRes = mockMvc.perform(get("/api/v1/payments/admin/export")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andReturn();
        assertThat(csvRes.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION))
                .contains("friendship-payments-export.csv");
    }

    @Test
    void shouldHandleWebhooksIdempotentlyAndHandleFailedPendingAndNetworkInterruptions() throws Exception {
        User clientUser = createUser("Webhook Client", "hook.client@acme.test", "StrongPass@123", RoleCode.CLIENT);
        Organization org = createOrganization("Webhook Org", "hook@acme.test");
        linkClient(clientUser, org);

        Invoice invoice = createInvoice("INV-2026-R002", org, new BigDecimal("5000.00"));
        String clientToken = signIn("hook.client@acme.test", "StrongPass@123");

        // Scenario 8: Gateway failure on create-order returns clean error and creates no settled payment
        doThrow(new BusinessRuleException("RAZORPAY_ORDER_FAILED", "Unable to initialize payment gateway order."))
                .when(razorpayService).createOrder(anyLong(), anyString(), anyString(), any());

        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", invoice.getId()))))
                .andExpect(status().isUnprocessableEntity());

        // Create two pending orders: one for webhook capture + one for failed gateway status
        doReturn(new RazorpayOrderResult("order_hook_cap", 500000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(500000L), eq("INR"), anyString(), any());

        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", invoice.getId()))))
                .andExpect(status().isCreated());

        // Scenario 5: Invalid webhook signature -> 403 Forbidden
        String capturedPayload = """
                {"id":"evt_cap_001","event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_hook_cap","order_id":"order_hook_cap","amount":500000,"currency":"INR","method":"netbanking","status":"captured"}}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/razorpay")
                        .header("X-Razorpay-Signature", "invalid_webhook_sig")
                        .header("X-Razorpay-Event-Id", "evt_cap_001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(capturedPayload))
                .andExpect(status().isForbidden());

        // Scenario 6: Valid webhook signature settles invoice, duplicate delivery is idempotent
        String validWebhookSig = hmacSha256(capturedPayload, razorpayProperties.getWebhookSecret());
        mockMvc.perform(post("/api/v1/payments/webhook/razorpay")
                        .header("X-Razorpay-Signature", validWebhookSig)
                        .header("X-Razorpay-Event-Id", "evt_cap_001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(capturedPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("processed"));

        mockMvc.perform(post("/api/v1/payments/webhook/razorpay")
                        .header("X-Razorpay-Signature", validWebhookSig)
                        .header("X-Razorpay-Event-Id", "evt_cap_001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(capturedPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("already_processed"));

        Invoice paidInv = invoiceRepository.findById(invoice.getId()).orElseThrow();
        assertThat(paidInv.getPaidAmount()).isEqualByComparingTo("5000.00");
        assertThat(paidInv.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);

        // Scenario 2 & 9: Pending and Failed direct advance payments
        doReturn(new RazorpayOrderResult("order_adv_fail", 200000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(200000L), eq("INR"), anyString(), any());

        MvcResult advRes = mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 2000))))
                .andExpect(status().isCreated())
                .andReturn();
        Long advPaymentId = objectMapper.readTree(advRes.getResponse().getContentAsString()).path("paymentId").asLong();

        // Pending payment status check
        String sigPending = hmacSha256("order_adv_fail|pay_adv_pending", razorpayProperties.getKeySecret());
        doReturn(new RazorpayPaymentSnapshot("pay_adv_pending", "order_adv_fail", 200000L, "INR", "created", "upi", null))
                .when(razorpayService).fetchPayment("pay_adv_pending");

        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_adv_fail",
                                "razorpay_payment_id", "pay_adv_pending",
                                "razorpay_signature", sigPending
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));

        // Failed payment via webhook marks FAILED cleanly
        String failPayload = """
                {"id":"evt_fail_001","event":"payment.failed","payload":{"payment":{"entity":{"id":"pay_adv_failed","order_id":"order_adv_fail","error_description":"Insufficient funds"}}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/razorpay")
                        .header("X-Razorpay-Signature", hmacSha256(failPayload, razorpayProperties.getWebhookSecret()))
                        .header("X-Razorpay-Event-Id", "evt_fail_001")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(failPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("processed"));

        mockMvc.perform(get("/api/v1/payments/" + advPaymentId + "/status")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FAILED"))
                .andExpect(jsonPath("$.failureReason").value("Insufficient funds"));

        // Verify endpoint failing snapshot must persist FAILED (must not roll back with BusinessRuleException)
        doReturn(new RazorpayOrderResult("order_adv_verify_fail", 150000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(150000L), eq("INR"), anyString(), any());

        MvcResult verifyFailOrderRes = mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 1500))))
                .andExpect(status().isCreated())
                .andReturn();
        Long verifyFailPayId = objectMapper.readTree(verifyFailOrderRes.getResponse().getContentAsString())
                .path("paymentId").asLong();

        String sigVerifyFail = hmacSha256("order_adv_verify_fail|pay_adv_verify_fail", razorpayProperties.getKeySecret());
        doReturn(new RazorpayPaymentSnapshot("pay_adv_verify_fail", "order_adv_verify_fail", 150000L, "INR", "failed", "card", "Bank declined"))
                .when(razorpayService).fetchPayment("pay_adv_verify_fail");

        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_adv_verify_fail",
                                "razorpay_payment_id", "pay_adv_verify_fail",
                                "razorpay_signature", sigVerifyFail
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("PAYMENT_FAILED"));

        mockMvc.perform(get("/api/v1/payments/" + verifyFailPayId + "/status")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FAILED"))
                .andExpect(jsonPath("$.failureReason").value("Bank declined"));

        // Direct advance payment captured must be counted in Admin summary totalCollected
        createUser("Hook Summary Admin", "hook.admin@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        String hookAdminToken = signIn("hook.admin@friendship.test", "StrongPass@123");

        doReturn(new RazorpayOrderResult("order_adv_ok", 250000L, "INR", "created"))
                .when(razorpayService).createOrder(eq(250000L), eq("INR"), anyString(), any());
        mockMvc.perform(post("/api/v1/payments/create-order")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 2500))))
                .andExpect(status().isCreated());

        String sigAdvOk = hmacSha256("order_adv_ok|pay_adv_ok", razorpayProperties.getKeySecret());
        doReturn(new RazorpayPaymentSnapshot("pay_adv_ok", "order_adv_ok", 250000L, "INR", "captured", "upi", null))
                .when(razorpayService).fetchPayment("pay_adv_ok");
        mockMvc.perform(post("/api/v1/payments/verify")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "razorpay_order_id", "order_adv_ok",
                                "razorpay_payment_id", "pay_adv_ok",
                                "razorpay_signature", sigAdvOk
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SETTLED"));

        mockMvc.perform(get("/api/v1/payments/admin/summary")
                        .header("Authorization", "Bearer " + hookAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCollected").value(7500.00));
    }

    private User createUser(String name, String email, String rawPassword, RoleCode roleCode) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setStatus(UserStatus.ACTIVE);
        u.setRoles(new HashSet<>(Set.of(role)));
        return userRepository.save(u);
    }

    private Organization createOrganization(String name, String billingEmail) {
        Organization o = new Organization();
        o.setName(name);
        o.setIndustry("IT Services");
        o.setStatus(OrganizationStatus.ACTIVE);
        o.setBillingEmail(billingEmail);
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
        inv.setTitle("Development Sprint Services");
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

    private String signIn(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("accessToken").asText();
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
}
