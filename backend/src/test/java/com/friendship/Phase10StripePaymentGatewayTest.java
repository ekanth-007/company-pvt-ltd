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
import com.friendship.modules.payments.config.StripeProperties;
import com.friendship.modules.payments.repository.PaymentRefundRepository;
import com.friendship.modules.payments.repository.PaymentWebhookRepository;
import com.friendship.modules.payments.service.StripeService;
import com.friendship.modules.payments.service.StripeService.StripeCheckoutSessionResult;
import com.friendship.modules.payments.service.StripeService.StripeRefundResult;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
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
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase10StripePaymentGatewayTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private StripeProperties stripeProperties;

    @MockitoSpyBean
    private StripeService stripeService;

    @Autowired
    private PaymentRefundRepository refundRepository;

    @Autowired
    private PaymentWebhookRepository webhookRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private NotificationRepository notificationRepository;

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
        refundRepository.deleteAll();
        webhookRepository.deleteAll();
        paymentRepository.deleteAll();
        invoiceRepository.deleteAll();
        clientContactRepository.deleteAll();
        organizationRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldSupportStripeCheckoutWebhooksMultiplePaymentsOwnershipAndRefunds() throws Exception {
        createUser("Stripe Admin", "stripe.admin@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        User clientUser = createUser("Stripe Client", "stripe.client@acme.test", "StrongPass@123", RoleCode.CLIENT);
        User otherClient = createUser("Other Client", "stripe.other@beta.test", "StrongPass@123", RoleCode.CLIENT);

        Organization org = createOrganization("Acme Stripe Org", "billing@acme.test");
        Organization otherOrg = createOrganization("Beta Org", "billing@beta.test");
        linkClient(clientUser, org);
        linkClient(otherClient, otherOrg);

        Invoice invoice = createInvoice("INV-2026-S001", org, new BigDecimal("10000.00"));
        String adminToken = signIn("stripe.admin@friendship.test", "StrongPass@123");
        String clientToken = signIn("stripe.client@acme.test", "StrongPass@123");
        String otherToken = signIn("stripe.other@beta.test", "StrongPass@123");

        // 10. Unauthorized customer cannot initiate Checkout Session for another org invoice
        mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceId", invoice.getId(),
                                "amount", 4000
                        ))))
                .andExpect(status().isForbidden());

        // 15 (Part A). Overpayment request rejected server-side
        mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceId", invoice.getId(),
                                "amount", 15000
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("OVERPAYMENT_REJECTED"));

        // 14 (Part 1). Partial Stripe Checkout Session 4000.00 INR = 400000 minor units
        doReturn(new StripeCheckoutSessionResult(
                "cs_test_s101",
                "https://checkout.stripe.com/c/pay/cs_test_s101",
                null,
                400000L,
                "INR",
                "open"
        )).when(stripeService).createCheckoutSession(
                eq(400000L), eq("INR"), anyString(), anyString(), anyString(), anyString(), anyString(), any());

        MvcResult s1Res = mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceId", invoice.getId(),
                                "amount", 4000
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sessionId").value("cs_test_s101"))
                .andExpect(jsonPath("$.checkoutUrl").value("https://checkout.stripe.com/c/pay/cs_test_s101"))
                .andExpect(jsonPath("$.publishableKey").value("pk_test_dummy_key_123456"))
                .andExpect(jsonPath("$.amountMinor").value(400000))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();
        Long pay1Id = objectMapper.readTree(s1Res.getResponse().getContentAsString()).path("paymentId").asLong();

        // 4. Invalid webhook signature rejected
        String completedPayload = """
                {"id":"evt_stripe_cap_1","type":"checkout.session.completed","data":{"object":{"id":"cs_test_s101","payment_intent":"pi_test_101","payment_status":"paid","amount_total":400000}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", "t=1700000000,v1=deadbeef")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(completedPayload))
                .andExpect(status().isForbidden());

        // 15 (Part B). Amount mismatch in webhook rejected without settling
        String mismatchPayload = """
                {"id":"evt_stripe_mismatch_1","type":"checkout.session.completed","data":{"object":{"id":"cs_test_s101","payment_intent":"pi_test_101","payment_status":"paid","amount_total":100}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(mismatchPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mismatchPayload))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("AMOUNT_MISMATCH"));

        // 1 & 5. Valid webhook settles payment + duplicate event is idempotent
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(completedPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(completedPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("processed"));

        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(completedPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(completedPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("already_processed"));

        // 6. Duplicate fulfillment event (payment_intent.succeeded) does not double-count invoice
        String piSucceededPayload = """
                {"id":"evt_stripe_pi_dup_1","type":"payment_intent.succeeded","data":{"object":{"id":"pi_test_101","amount_received":400000}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(piSucceededPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(piSucceededPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("processed"));

        Invoice partialInv = invoiceRepository.findById(invoice.getId()).orElseThrow();
        assertThat(partialInv.getPaidAmount()).isEqualByComparingTo("4000.00");
        assertThat(partialInv.getBalanceDue()).isEqualByComparingTo("6000.00");
        assertThat(partialInv.getPaymentStatus()).isEqualTo(PaymentStatus.PARTIALLY_PAID);

        // 10 (Part B). Unauthorized customer cannot inspect status or history
        mockMvc.perform(get("/api/v1/payments/" + pay1Id + "/status")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/payments/history/" + invoice.getId())
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());

        // 14 (Part 2). Remaining balance checkout 6000.00 INR
        doReturn(new StripeCheckoutSessionResult(
                "cs_test_s102",
                "https://checkout.stripe.com/c/pay/cs_test_s102",
                "pi_test_102",
                600000L,
                "INR",
                "open"
        )).when(stripeService).createCheckoutSession(
                eq(600000L), eq("INR"), anyString(), anyString(), anyString(), anyString(), anyString(), any());

        mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "invoiceId", invoice.getId()
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amountMinor").value(600000));

        String completed2 = """
                {"id":"evt_stripe_cap_2","type":"checkout.session.completed","data":{"object":{"id":"cs_test_s102","payment_intent":"pi_test_102","payment_status":"paid","amount_total":600000}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(completed2))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(completed2))
                .andExpect(status().isOk());

        Invoice settledInv = invoiceRepository.findById(invoice.getId()).orElseThrow();
        assertThat(settledInv.getPaidAmount()).isEqualByComparingTo("10000.00");
        assertThat(settledInv.getBalanceDue()).isEqualByComparingTo("0.00");
        assertThat(settledInv.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);

        // 11. Client user cannot trigger refund
        mockMvc.perform(post("/api/v1/payments/" + pay1Id + "/refund")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());

        // 13. Partial refund on pay1 (1500.00) + over-refund rejected
        doReturn(new StripeRefundResult("re_stripe_1a", 150000L, "INR", "succeeded"))
                .when(stripeService).createRefund("pi_test_101", 150000L, "Scope adjustment");

        mockMvc.perform(post("/api/v1/payments/" + pay1Id + "/refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 1500,
                                "reason", "Scope adjustment"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PARTIALLY_REFUNDED"))
                .andExpect(jsonPath("$.refundedAmount").value(1500.00))
                .andExpect(jsonPath("$.stripePaymentIntentId").value("pi_test_101"));

        mockMvc.perform(post("/api/v1/payments/" + pay1Id + "/refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 3000))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("REFUND_EXCEEDS_BALANCE"));

        // 12. Full remaining refund (2500.00) on pay1 + duplicate webhook refund idempotency
        doReturn(new StripeRefundResult("re_stripe_1b", 250000L, "INR", "succeeded"))
                .when(stripeService).createRefund("pi_test_101", 250000L, null);

        mockMvc.perform(post("/api/v1/payments/" + pay1Id + "/refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REFUNDED"))
                .andExpect(jsonPath("$.refundedAmount").value(4000.00));

        // Webhook charge.refunded with existing refund IDs must not double-refund
        String chargeRefundedPayload = """
                {"id":"evt_stripe_chg_ref_1","type":"charge.refunded","data":{"object":{"id":"ch_101","payment_intent":"pi_test_101","amount_refunded":400000,"refunds":{"data":[{"id":"re_stripe_1a","amount":150000,"status":"succeeded"},{"id":"re_stripe_1b","amount":250000,"status":"succeeded"}]}}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(chargeRefundedPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(chargeRefundedPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/payments/history/" + invoice.getId())
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void shouldHandleStripeAsyncSuccessFailureCancelledAndNetworkInterruptions() throws Exception {
        User clientUser = createUser("Async Client", "stripe.async@acme.test", "StrongPass@123", RoleCode.CLIENT);
        Organization org = createOrganization("Async Stripe Org", "async@acme.test");
        linkClient(clientUser, org);

        Invoice invoice = createInvoice("INV-2026-S002", org, new BigDecimal("5000.00"));
        String clientToken = signIn("stripe.async@acme.test", "StrongPass@123");

        // 7. Network interruption when calling Stripe Checkout API -> clean 422 and no settled record
        doThrow(new BusinessRuleException("STRIPE_SESSION_FAILED", "Unable to initialize Stripe Checkout session."))
                .when(stripeService).createCheckoutSession(anyLong(), anyString(), anyString(), anyString(), anyString(), anyString(), anyString(), any());

        mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", invoice.getId()))))
                .andExpect(status().isUnprocessableEntity());

        // 3 & 8. Checkout created -> customer returns/cancels OR async unpaid -> only async_payment_succeeded settles
        doReturn(new StripeCheckoutSessionResult(
                "cs_test_async_1",
                "https://checkout.stripe.com/c/pay/cs_test_async_1",
                "pi_async_1",
                500000L,
                "INR",
                "open"
        )).when(stripeService).createCheckoutSession(
                eq(500000L), eq("INR"), anyString(), anyString(), anyString(), anyString(), anyString(), any());

        MvcResult asyncRes = mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("invoiceId", invoice.getId()))))
                .andExpect(status().isCreated())
                .andReturn();
        Long asyncPayId = objectMapper.readTree(asyncRes.getResponse().getContentAsString()).path("paymentId").asLong();

        // Session completed with payment_status="unpaid" (delayed/bank method) must stay PENDING
        String asyncPendingPayload = """
                {"id":"evt_async_pending","type":"checkout.session.completed","data":{"object":{"id":"cs_test_async_1","payment_intent":"pi_async_1","payment_status":"unpaid","amount_total":500000}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(asyncPendingPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(asyncPendingPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/payments/" + asyncPayId + "/status")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));

        // 8. Delayed async success event settles invoice
        String asyncSuccessPayload = """
                {"id":"evt_async_ok","type":"checkout.session.async_payment_succeeded","data":{"object":{"id":"cs_test_async_1","payment_intent":"pi_async_1","payment_status":"paid","amount_total":500000}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(asyncSuccessPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(asyncSuccessPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/payments/" + asyncPayId + "/status")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SETTLED"));

        // 2 & 9. Declined card / async failure on direct advance payment
        doReturn(new StripeCheckoutSessionResult(
                "cs_test_fail_1",
                "https://checkout.stripe.com/c/pay/cs_test_fail_1",
                "pi_fail_1",
                200000L,
                "INR",
                "open"
        )).when(stripeService).createCheckoutSession(
                eq(200000L), eq("INR"), anyString(), anyString(), anyString(), anyString(), anyString(), any());

        MvcResult failOrderRes = mockMvc.perform(post("/api/v1/payments/create-checkout-session")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("amount", 2000))))
                .andExpect(status().isCreated())
                .andReturn();
        Long failPayId = objectMapper.readTree(failOrderRes.getResponse().getContentAsString()).path("paymentId").asLong();

        String piFailPayload = """
                {"id":"evt_pi_fail_1","type":"payment_intent.payment_failed","data":{"object":{"id":"pi_fail_1","last_payment_error":{"message":"Your card was declined."}}}}
                """;
        mockMvc.perform(post("/api/v1/payments/webhook/stripe")
                        .header("Stripe-Signature", stripeSignature(piFailPayload))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(piFailPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/payments/" + failPayId + "/status")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FAILED"))
                .andExpect(jsonPath("$.failureReason").value("Your card was declined."));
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

    private String stripeSignature(String payload) throws Exception {
        long timestamp = Instant.now().getEpochSecond();
        String signedPayload = timestamp + "." + payload;
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(stripeProperties.getWebhookSecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal(signedPayload.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder(hash.length * 2);
        for (byte b : hash) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit(b & 0xF, 16));
        }
        return "t=" + timestamp + ",v1=" + sb;
    }
}
