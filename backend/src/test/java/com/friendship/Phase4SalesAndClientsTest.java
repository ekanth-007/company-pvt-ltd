package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase4SalesAndClientsTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private QuotationVersionRepository quotationVersionRepository;

    @Autowired
    private QuotationRepository quotationRepository;

    @Autowired
    private ContractRepository contractRepository;

    @Autowired
    private ClientContactRepository clientContactRepository;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        notificationRepository.deleteAll();
        paymentRepository.deleteAll();
        invoiceRepository.deleteAll();
        projectRepository.deleteAll();
        quotationVersionRepository.deleteAll();
        quotationRepository.deleteAll();
        contractRepository.deleteAll();
        clientContactRepository.deleteAll();
        organizationRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    private void createUser(String email, String fullName, RoleCode roleCode) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode("SecretPass#123"));
        user.setFullName(fullName);
        user.setStatus(UserStatus.ACTIVE);
        user.setRoles(new HashSet<>(Set.of(role)));
        userRepository.save(user);
    }

    private String signIn(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "SecretPass#123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .get("accessToken").asText();
    }

    @Test
    void quotationServerPricingLifecycleAndVersionHistoryWork() throws Exception {
        createUser("sales@friendship.local", "Ananya Kulkarni", RoleCode.SALES_MANAGER);
        createUser("pm@friendship.local", "Priya Nair", RoleCode.PROJECT_MANAGER);

        String salesToken = signIn("sales@friendship.local");
        String pmToken = signIn("pm@friendship.local");

        // PM cannot access sales quotations
        mockMvc.perform(get("/api/sales/quotations").header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isForbidden());

        // Create quotation with rateRef item + discounted explicit item
        // Item 1: qty=2 * rateRef RATE_ARCH_DAY(18000) = 36000, discount=NONE(0), tax=GST_18(6480) -> 42480
        // Item 2: qty=1 * 100000 = 100000, discount=VOLUME_10(10000), taxable=90000, tax=GST_18(16200) -> 106200
        // Totals: subtotal=136000.00, discountTotal=10000.00, taxTotal=22680.00, grandTotal=148680.00
        Map<String, Object> createBody = Map.of(
                "title", "Enterprise Portal Modernization",
                "clientName", "Sahyadri FinTech Solutions",
                "contactName", "Rohan Deshmukh",
                "contactEmail", "rohan@sahyadri.example",
                "currency", "INR",
                "items", List.of(
                        Map.of(
                                "itemName", "Architecture Blueprint",
                                "quantity", 2,
                                "rateRef", "RATE_ARCH_DAY",
                                "taxCode", "GST_18",
                                "discountCode", "NONE"
                        ),
                        Map.of(
                                "itemName", "Core API Sprint",
                                "quantity", 1,
                                "unitPriceInput", 100000,
                                "taxCode", "GST_18",
                                "discountCode", "VOLUME_10"
                        )
                )
        );

        MvcResult createRes = mockMvc.perform(post("/api/sales/quotations")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createBody)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("DRAFT"))
                .andExpect(jsonPath("$.item.version").value(1))
                .andExpect(jsonPath("$.item.subtotal").value(136000.00))
                .andExpect(jsonPath("$.item.discountTotal").value(10000.00))
                .andExpect(jsonPath("$.item.taxTotal").value(22680.00))
                .andExpect(jsonPath("$.item.grandTotal").value(148680.00))
                .andExpect(jsonPath("$.capabilities.canSubmitForApproval").value(true))
                .andReturn();

        Long quotationId = objectMapper.readTree(createRes.getResponse().getContentAsString())
                .get("item").get("id").asLong();

        // Cannot send before approval
        mockMvc.perform(post("/api/sales/quotations/" + quotationId + "/send")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

        // Update DRAFT quotation (version 2)
        Map<String, Object> updateBody = Map.of(
                "title", "Enterprise Portal Modernization v2",
                "clientName", "Sahyadri FinTech Solutions",
                "contactName", "Rohan Deshmukh",
                "contactEmail", "rohan@sahyadri.example",
                "currency", "INR",
                "items", List.of(
                        Map.of(
                                "itemName", "Architecture Blueprint",
                                "quantity", 1,
                                "rateRef", "RATE_ARCH_DAY",
                                "taxCode", "GST_18",
                                "discountCode", "NONE"
                        )
                )
        );
        mockMvc.perform(put("/api/sales/quotations/" + quotationId)
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateBody)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.version").value(2))
                .andExpect(jsonPath("$.item.grandTotal").value(21240.00));

        // Reject validUntil earlier than issueDate
        Map<String, Object> invalidDatesBody = Map.of(
                "title", "Invalid Validity Quote",
                "clientName", "Sahyadri FinTech Solutions",
                "currency", "INR",
                "issueDate", LocalDate.of(2026, 12, 20).toString(),
                "validUntil", LocalDate.of(2026, 12, 10).toString(),
                "items", List.of(Map.of(
                        "itemName", "Architecture Blueprint",
                        "quantity", 1,
                        "rateRef", "RATE_ARCH_DAY",
                        "taxCode", "GST_18",
                        "discountCode", "NONE"
                ))
        );
        mockMvc.perform(post("/api/sales/quotations")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDatesBody)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_QUOTATION_DATES"));

        // Submit -> Approve -> Send
        mockMvc.perform(post("/api/sales/quotations/" + quotationId + "/submit-approval")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"Ready for review\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("PENDING_APPROVAL"))
                .andExpect(jsonPath("$.item.version").value(3))
                .andExpect(jsonPath("$.capabilities.canReject").value(true));

        // Reject a separate PENDING_APPROVAL quotation and verify REJECTED transition
        MvcResult rejectDraftRes = mockMvc.perform(post("/api/sales/quotations")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateBody)))
                .andExpect(status().isCreated())
                .andReturn();
        Long rejectQtId = objectMapper.readTree(rejectDraftRes.getResponse().getContentAsString())
                .get("item").get("id").asLong();
        mockMvc.perform(post("/api/sales/quotations/" + rejectQtId + "/submit-approval")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/sales/quotations/" + rejectQtId + "/reject")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"Margin too low\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("REJECTED"))
                .andExpect(jsonPath("$.capabilities.canReject").value(false));

        mockMvc.perform(post("/api/sales/quotations/" + quotationId + "/approve")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"comment\":\"Approved by commercial lead\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("APPROVED"))
                .andExpect(jsonPath("$.item.version").value(4))
                .andExpect(jsonPath("$.capabilities.canSend").value(true));

        // Editing APPROVED quotation is locked
        mockMvc.perform(put("/api/sales/quotations/" + quotationId)
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateBody)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("QUOTATION_LOCKED"));

        mockMvc.perform(post("/api/sales/quotations/" + quotationId + "/send")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientEmail\":\"procurement@sahyadri.example\",\"message\":\"Please review.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("SENT"))
                .andExpect(jsonPath("$.item.version").value(5));

        mockMvc.perform(get("/api/sales/quotations/" + quotationId + "/versions")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(5))
                .andExpect(jsonPath("$.items[0].version").value(5));
    }

    @Test
    void clientsContactsContractsAndFinancialAggregationsWork() throws Exception {
        createUser("sales@friendship.local", "Rohan Deshmukh", RoleCode.SALES_MANAGER);
        createUser("pm@friendship.local", "Priya Nair", RoleCode.PROJECT_MANAGER);
        createUser("client@friendship.local", "Vikram Client", RoleCode.CLIENT);

        String salesToken = signIn("sales@friendship.local");
        String pmToken = signIn("pm@friendship.local");
        String clientToken = signIn("client@friendship.local");

        // CLIENT gets 403 on admin clients directory
        mockMvc.perform(get("/api/clients").header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden());

        // Create client organization
        MvcResult clientRes = mockMvc.perform(post("/api/clients")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Kaveri Health Diagnostics",
                                "industry", "Healthcare",
                                "status", "ONBOARDING",
                                "location", "Bengaluru, Karnataka",
                                "billingEmail", "finance@kaveri.example"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("ONBOARDING"))
                .andReturn();
        Long clientId = objectMapper.readTree(clientRes.getResponse().getContentAsString())
                .get("item").get("id").asLong();

        // PM can read clients (clients:read) but cannot create (no clients:write)
        mockMvc.perform(get("/api/clients").header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.filters.industries[0]").value("Healthcare"))
                .andExpect(jsonPath("$.capabilities.canCreate").value(false));

        // Add two contacts; second marked primary clears first's primary flag
        MvcResult c1Res = mockMvc.perform(post("/api/clients/" + clientId + "/contacts")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Dr. Arvind Nair",
                                "email", "arvind@kaveri.example",
                                "jobTitle", "CDO",
                                "isPrimary", true
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.isPrimary").value(true))
                .andReturn();

        mockMvc.perform(post("/api/clients/" + clientId + "/contacts")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Meera Finance",
                                "email", "meera@kaveri.example",
                                "jobTitle", "VP Finance",
                                "isPrimary", true
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.isPrimary").value(true));

        Long firstContactId = objectMapper.readTree(c1Res.getResponse().getContentAsString())
                .get("item").get("id").asLong();
        assertThat(clientContactRepository.findById(firstContactId).orElseThrow().isPrimary()).isFalse();

        // Reject billedAmount > contractValue
        mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "clientId", clientId,
                                "title", "Invalid Contract",
                                "contractType", "MSA",
                                "contractValue", 100000,
                                "billedAmount", 150000
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_CONTRACT_AMOUNTS"));

        // Create valid ACTIVE contract -> server computes remainingAmount and PARTIALLY_PAID
        MvcResult ctrRes = mockMvc.perform(post("/api/contracts")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "clientId", clientId,
                                "title", "Diagnostic Portal MSA",
                                "contractType", "Master Services Agreement",
                                "status", "ACTIVE",
                                "currency", "INR",
                                "contractValue", 1000000,
                                "billedAmount", 400000,
                                "storageKey", "../../etc/passwd",
                                "fileName", "msa.pdf"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.remainingAmount").value(600000.00))
                .andExpect(jsonPath("$.item.paymentStatus").value("PARTIALLY_PAID"))
                .andReturn();
        Long contractId = objectMapper.readTree(ctrRes.getResponse().getContentAsString())
                .get("item").get("id").asLong();

        // Path traversal storageKey is blocked cleanly
        mockMvc.perform(get("/api/contracts/" + contractId + "/download")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isNotFound());

        // Client detail & relationship summary reflect contracts and primary contact
        mockMvc.perform(get("/api/clients/" + clientId + "/relationship-summary")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeContractsCount").value(1))
                .andExpect(jsonPath("$.totalContractValue").value(1000000.00))
                .andExpect(jsonPath("$.billedTotal").value(400000.00))
                .andExpect(jsonPath("$.outstandingBalance").value(600000.00))
                .andExpect(jsonPath("$.paymentStatus").value("PARTIALLY_PAID"))
                .andExpect(jsonPath("$.contactsCount").value(2))
                .andExpect(jsonPath("$.primaryContactName").value("Meera Finance"));
    }

    @Test
    void clientBalancesIncludeProjectBudgetsAdvancePaymentsAndInvoices() throws Exception {
        createUser("sales2@friendship.local", "Rohan Deshmukh", RoleCode.SALES_MANAGER);
        String salesToken = signIn("sales2@friendship.local");

        Organization partialOrg = new Organization();
        partialOrg.setName("Portal Client Org");
        partialOrg.setIndustry("Client Services");
        partialOrg.setStatus(OrganizationStatus.ACTIVE);
        partialOrg = organizationRepository.save(partialOrg);

        Project activeProject = new Project();
        activeProject.setCode("PRJ-BAL-001");
        activeProject.setName("Portal Demo Website");
        activeProject.setOrganization(partialOrg);
        activeProject.setStatus(ProjectStatus.ACTIVE);
        activeProject.setCurrency("INR");
        activeProject.setBudgetAmount(new BigDecimal("50000.00"));
        activeProject = projectRepository.save(activeProject);

        Payment advance = new Payment();
        advance.setOrganization(partialOrg);
        advance.setProject(activeProject);
        advance.setReceiptNumber("RCPT-ADV-001");
        advance.setReferenceNumber("TXN-ADV-001");
        advance.setPaidAt(Instant.now());
        advance.setAmount(new BigDecimal("25000.00"));
        advance.setCurrency("INR");
        advance.setMethodLabel("UPI");
        advance.setStatus("SETTLED");
        paymentRepository.save(advance);

        Organization unpaidOrg = new Organization();
        unpaidOrg.setName("Unpaid Budget Org");
        unpaidOrg.setIndustry("Client Services");
        unpaidOrg.setStatus(OrganizationStatus.ACTIVE);
        unpaidOrg = organizationRepository.save(unpaidOrg);

        Project unpaidProject = new Project();
        unpaidProject.setCode("PRJ-BAL-002");
        unpaidProject.setName("ERP Rollout");
        unpaidProject.setOrganization(unpaidOrg);
        unpaidProject.setStatus(ProjectStatus.PLANNING);
        unpaidProject.setCurrency("INR");
        unpaidProject.setBudgetAmount(new BigDecimal("40000.00"));
        projectRepository.save(unpaidProject);

        // Directory list reflects project budgets & advance payments even without Contract records
        mockMvc.perform(get("/api/clients")
                        .param("search", "Portal Client Org")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].activeContractsCount").value(0))
                .andExpect(jsonPath("$.items[0].billedTotal").value(25000.00))
                .andExpect(jsonPath("$.items[0].outstandingBalance").value(25000.00))
                .andExpect(jsonPath("$.items[0].paymentStatus").value("PARTIALLY_PAID"))
                .andExpect(jsonPath("$.items[0].relationshipSummary.activeProjectsCount").value(1));

        mockMvc.perform(get("/api/clients")
                        .param("search", "Unpaid Budget Org")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].billedTotal").value(0.00))
                .andExpect(jsonPath("$.items[0].outstandingBalance").value(40000.00))
                .andExpect(jsonPath("$.items[0].paymentStatus").value("UNPAID"));

        // Adding an unpaid invoice for the remaining milestone on Portal Client Org must NOT double-count balance due
        Invoice remainingInv = new Invoice();
        remainingInv.setOrganization(partialOrg);
        remainingInv.setProject(activeProject);
        remainingInv.setInvoiceNumber("INV-BAL-001");
        remainingInv.setTitle("Final Delivery Milestone");
        remainingInv.setIssueDate(LocalDate.now());
        remainingInv.setDueDate(LocalDate.now().plusDays(15));
        remainingInv.setCurrency("INR");
        remainingInv.setSubtotal(new BigDecimal("25000.00"));
        remainingInv.setGrandTotal(new BigDecimal("25000.00"));
        remainingInv.setPaidAmount(BigDecimal.ZERO);
        remainingInv.setBalanceDue(new BigDecimal("25000.00"));
        remainingInv.setPaymentStatus(PaymentStatus.UNPAID);
        invoiceRepository.save(remainingInv);

        mockMvc.perform(get("/api/clients/" + partialOrg.getId() + "/relationship-summary")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.billedTotal").value(50000.00))
                .andExpect(jsonPath("$.outstandingBalance").value(25000.00))
                .andExpect(jsonPath("$.paymentStatus").value("PARTIALLY_PAID"))
                .andExpect(jsonPath("$.activeProjectsCount").value(1));
    }
}
