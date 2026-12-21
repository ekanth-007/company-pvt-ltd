package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.ClientContact;
import com.friendship.entity.Enquiry;
import com.friendship.entity.Organization;
import com.friendship.entity.Project;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.DeliverableApprovalRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.EnquiryRepository;
import com.friendship.repository.InvoiceItemRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.NotificationRepository;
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
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase7BillingReportsSettingsDashboardTest {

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
    private NotificationRepository notificationRepository;

    @Autowired
    private TicketMessageRepository ticketMessageRepository;

    @Autowired
    private SupportTicketRepository supportTicketRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private InvoiceItemRepository invoiceItemRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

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
    private EnquiryRepository enquiryRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        notificationRepository.deleteAll();
        ticketMessageRepository.deleteAll();
        supportTicketRepository.deleteAll();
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
        quotationVersionRepository.deleteAll();
        quotationRepository.deleteAll();
        contractRepository.deleteAll();
        clientContactRepository.deleteAll();
        organizationRepository.deleteAll();
        enquiryRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldCalculateInvoicesRecordPaymentsAndPreventOverpayment() throws Exception {
        createUser("Finance Admin", "finance.admin@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        createUser("PM User", "pm.billing@friendship.test", "StrongPass@123", RoleCode.PROJECT_MANAGER);
        User clientUser = createUser("Client Payer", "billing.client@acme.test", "StrongPass@123", RoleCode.CLIENT);

        Organization org = createOrganization("Acme Enterprise", "billing@acme.test");
        ClientContact contact = new ClientContact();
        contact.setOrganization(org);
        contact.setUser(clientUser);
        contact.setFullName(clientUser.getFullName());
        contact.setEmail(clientUser.getEmail());
        contact.setPrimary(true);
        clientContactRepository.save(contact);

        String adminToken = signIn("finance.admin@friendship.test", "StrongPass@123");
        String pmToken = signIn("pm.billing@friendship.test", "StrongPass@123");
        String clientToken = signIn("billing.client@acme.test", "StrongPass@123");

        // Create invoice with authoritative pricing:
        // qty=2 * RATE_DEV_SPRINT(125000) = 250000, VOLUME_10 discount = 25000, taxable = 225000, GST_18 = 40500 -> grandTotal = 265500.00
        MvcResult invRes = mockMvc.perform(post("/api/billing/invoices")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Sprint 1 & 2 Delivery Milestone",
                                "organizationId", org.getId(),
                                "currency", "INR",
                                "items", List.of(Map.of(
                                        "itemName", "Engineering Sprint Delivery",
                                        "quantity", 2,
                                        "rateRef", "RATE_DEV_SPRINT",
                                        "discountCode", "VOLUME_10",
                                        "taxCode", "GST_18"
                                ))
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.subtotal").value(250000.00))
                .andExpect(jsonPath("$.item.discountTotal").value(25000.00))
                .andExpect(jsonPath("$.item.taxTotal").value(40500.00))
                .andExpect(jsonPath("$.item.grandTotal").value(265500.00))
                .andExpect(jsonPath("$.item.balanceDue").value(265500.00))
                .andExpect(jsonPath("$.item.paymentStatus").value("UNPAID"))
                .andReturn();
        Long invoiceId = objectMapper.readTree(invRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        // Record partial payment 100000.00
        MvcResult payRes = mockMvc.perform(post("/api/billing/invoices/" + invoiceId + "/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 100000,
                                "paymentMethodLabel", "NEFT Bank Transfer",
                                "referenceNumber", "UTR-9001122"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.receiptNumber").isNotEmpty())
                .andExpect(jsonPath("$.item.status").value("SETTLED"))
                .andReturn();
        Long paymentId = objectMapper.readTree(payRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        // Admin invoice & payment print/download metadata endpoints return 200 with fileName
        mockMvc.perform(get("/api/billing/invoices/" + invoiceId + "/print")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fileName").isNotEmpty());

        mockMvc.perform(get("/api/billing/payments/" + paymentId + "/print")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fileName").isNotEmpty());

        // Authorized client can prepare print metadata for their organization invoice
        mockMvc.perform(get("/api/client/invoices/" + invoiceId + "/print")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fileName").isNotEmpty());

        // Reject overpayment > remaining 165500.00
        mockMvc.perform(post("/api/billing/invoices/" + invoiceId + "/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 200000,
                                "paymentMethodLabel", "RTGS",
                                "referenceNumber", "UTR-OVERPAY"
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("OVERPAYMENT_REJECTED"));

        // Record final balance 165500.00
        mockMvc.perform(post("/api/billing/invoices/" + invoiceId + "/payments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 165500,
                                "paymentMethodLabel", "NEFT Bank Transfer",
                                "referenceNumber", "UTR-9001199"
                        ))))
                .andExpect(status().isCreated());

        // Invoice list shows PAID & summary settled
        mockMvc.perform(get("/api/billing/invoices")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.items[0].paidAmount").value(265500.00))
                .andExpect(jsonPath("$.items[0].balanceDue").value(0.00))
                .andExpect(jsonPath("$.summary.totalInvoiced").value(265500.00))
                .andExpect(jsonPath("$.summary.totalPaid").value(265500.00))
                .andExpect(jsonPath("$.summary.outstandingBalance").value(0.00));

        // Client portal billing shows invoice & 2 payment receipts + client received notifications
        mockMvc.perform(get("/api/client/invoices")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.items[0].paymentRecords.length()").value(2));

        mockMvc.perform(get("/api/client/notifications")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(3));

        // RBAC boundaries: PM and Client cannot call Admin Billing
        mockMvc.perform(get("/api/billing/invoices")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/billing/invoices")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldGenerateReportsExportCsvManageSettingsAndScopeDashboard() throws Exception {
        createUser("Super Admin", "super.phase7@friendship.test", "StrongPass@123", RoleCode.SUPER_ADMIN);
        createUser("CMS Admin", "admin.phase7@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        User pm = createUser("Project Manager", "pm.phase7@friendship.test", "StrongPass@123", RoleCode.PROJECT_MANAGER);
        createUser("Dev Member", "dev.phase7@friendship.test", "StrongPass@123", RoleCode.DEVELOPER);

        Organization org = createOrganization("Vertex Analytics", "finance@vertex.test");
        Enquiry enquiry = new Enquiry();
        enquiry.setReferenceCode("ENQ-2026-7001");
        enquiry.setName("Karan Rao");
        enquiry.setEmail("karan@vertex.test");
        enquiry.setServiceInterest("Cloud Architecture");
        enquiry.setMessage("Looking for cloud modernization.");
        enquiryRepository.save(enquiry);

        Project project = new Project();
        project.setCode("PRJ-2026-7001");
        project.setName("Vertex Cloud Mesh");
        project.setOrganization(org);
        project.setOwner(pm);
        project.setStatus(ProjectStatus.ACTIVE);
        project.setProgressPercent(45);
        projectRepository.save(project);

        String superToken = signIn("super.phase7@friendship.test", "StrongPass@123");
        String adminToken = signIn("admin.phase7@friendship.test", "StrongPass@123");
        String pmToken = signIn("pm.phase7@friendship.test", "StrongPass@123");
        String devToken = signIn("dev.phase7@friendship.test", "StrongPass@123");

        // All 6 report domains return 200 for SUPER_ADMIN
        for (String domain : List.of("SALES", "ENQUIRY", "PROJECT", "TASK", "SUPPORT", "FINANCE")) {
            mockMvc.perform(get("/api/reports")
                            .header("Authorization", "Bearer " + superToken)
                            .param("domain", domain)
                            .param("dateRange", "30d"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.domain").value(domain))
                    .andExpect(jsonPath("$.capabilities.canExport").value(true));
        }

        // Export CSV for PROJECT report
        MvcResult csvRes = mockMvc.perform(get("/api/reports/export")
                        .header("Authorization", "Bearer " + superToken)
                        .param("domain", "PROJECT")
                        .param("dateRange", "30d"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/csv"))
                .andReturn();
        assertThat(csvRes.getResponse().getHeader(HttpHeaders.CONTENT_DISPOSITION))
                .contains("friendship-project-30d.csv");
        assertThat(csvRes.getResponse().getContentAsString()).contains("Project Status");
        assertThat(csvRes.getResponse().getContentAsString()).contains("ACTIVE");

        // PM can access PROJECT report, but FINANCE report is forbidden (no billing:read)
        mockMvc.perform(get("/api/reports")
                        .header("Authorization", "Bearer " + pmToken)
                        .param("domain", "PROJECT"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/reports")
                        .header("Authorization", "Bearer " + pmToken)
                        .param("domain", "FINANCE"))
                .andExpect(status().isForbidden());

        // Settings CRUD (Organization, Notifications, CMS) & Admin Profile
        mockMvc.perform(put("/api/settings/organization")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyName", "Friendship Global Tech",
                                "legalName", "Friendship IT Services & Consulting Pvt. Ltd.",
                                "supportEmail", "care@friendship.local",
                                "defaultTimezone", "Asia/Kolkata",
                                "defaultCurrency", "INR"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.companyName").value("Friendship Global Tech"));

        mockMvc.perform(put("/api/settings/notifications")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "digestFrequency", "HOURLY",
                                "escalationEmail", "escalations@friendship.local",
                                "enableEmailNotifications", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.digestFrequency").value("HOURLY"));

        // ADMIN can edit general CMS copy, but cannot alter website plan prices
        mockMvc.perform(put("/api/settings/cms")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "siteTitle", "Friendship Tech Services",
                                "announcementBannerEnabled", false,
                                "maintenanceMode", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capabilities.canEditWebsitePrices").value(false));

        mockMvc.perform(put("/api/settings/cms")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "siteTitle", "Friendship Tech Services",
                                "basicPlanPrice", "₹1,999"
                        ))))
                .andExpect(status().isForbidden());

        // SUPER_ADMIN updates CMS & custom website plan prices, reflected publicly
        mockMvc.perform(put("/api/settings/cms")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "siteTitle", "Friendship Technology Partners",
                                "announcementBannerEnabled", true,
                                "announcementBannerText", "ISO 27001 readiness certified",
                                "maintenanceMode", false,
                                "basicPlanPrice", "₹3,499",
                                "standardPlanPrice", "₹5,999",
                                "premiumPlanPrice", "₹14,999",
                                "enterprisePlanPrice", "₹29,999+"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capabilities.hasCmsApi").value(true))
                .andExpect(jsonPath("$.capabilities.canEditWebsitePrices").value(true))
                .andExpect(jsonPath("$.item.announcementBannerEnabled").value(true))
                .andExpect(jsonPath("$.item.basicPlanPrice").value("₹3,499"))
                .andExpect(jsonPath("$.item.enterprisePlanPrice").value("₹29,999+"));

        mockMvc.perform(get("/api/public/website-plans"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.basicPlanPrice").value("₹3,499"))
                .andExpect(jsonPath("$.standardPlanPrice").value("₹5,999"))
                .andExpect(jsonPath("$.premiumPlanPrice").value("₹14,999"))
                .andExpect(jsonPath("$.enterprisePlanPrice").value("₹29,999+"));

        // ADMIN can update general CMS copy without altering previously saved SUPER_ADMIN custom plan prices
        mockMvc.perform(put("/api/settings/cms")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "siteTitle", "Friendship Enterprise Solutions",
                                "metaDescription", "Updated SEO description",
                                "announcementBannerEnabled", false,
                                "maintenanceMode", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.siteTitle").value("Friendship Enterprise Solutions"))
                .andExpect(jsonPath("$.item.basicPlanPrice").value("₹3,499"));

        // Reject invalid websiteUrl scheme and invalid escalationEmail
        mockMvc.perform(put("/api/settings/organization")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyName", "Friendship Global Tech",
                                "supportEmail", "care@friendship.local",
                                "websiteUrl", "ftp://invalid.local",
                                "defaultTimezone", "Asia/Kolkata",
                                "defaultCurrency", "INR"
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_WEBSITE_URL"));

        mockMvc.perform(put("/api/settings/notifications")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "digestFrequency", "DAILY",
                                "escalationEmail", "not-an-email"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/admin/profile")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Super Admin Updated",
                                "phone", "+91-9811122334",
                                "jobTitle", "VP Engineering",
                                "department", "Executive",
                                "timezone", "Asia/Kolkata",
                                "preferences", Map.of("notifyDailyDigest", true)
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.name").value("Super Admin Updated"))
                .andExpect(jsonPath("$.item.preferences.notifyDailyDigest").value(true));

        // Developer cannot update organization settings
        mockMvc.perform(put("/api/settings/organization")
                        .header("Authorization", "Bearer " + devToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "companyName", "Blocked Edit",
                                "supportEmail", "x@y.com",
                                "defaultTimezone", "UTC",
                                "defaultCurrency", "INR"
                        ))))
                .andExpect(status().isForbidden());

        // Capability-scoped Admin Dashboard
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + superToken)
                        .param("dateRange", "30d"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kpis.enquiries").exists())
                .andExpect(jsonPath("$.kpis.activeProjects").exists())
                .andExpect(jsonPath("$.trends.length()").value(4))
                .andExpect(jsonPath("$.recentActivity").isArray());

        // PM does not have enquiries:read or crm:read -> enquiries KPI omitted while activeProjects KPI present
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + pmToken)
                        .param("dateRange", "30d"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kpis.enquiries").doesNotExist())
                .andExpect(jsonPath("$.kpis.activeProjects").exists());
    }

    @Test
    void shouldSupportClientPaymentSubmissionAndAdminVerification() throws Exception {
        createUser("Finance Admin", "finance.verify@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        User clientUser = createUser("Client Payer", "payer@acme.test", "StrongPass@123", RoleCode.CLIENT);
        User otherClient = createUser("Other Client", "other@beta.test", "StrongPass@123", RoleCode.CLIENT);

        Organization acmeOrg = createOrganization("Acme Corp", "ap@acme.test");
        Organization otherOrg = createOrganization("Beta Corp", "ap@beta.test");

        ClientContact c1 = new ClientContact();
        c1.setOrganization(acmeOrg);
        c1.setUser(clientUser);
        c1.setFullName(clientUser.getFullName());
        c1.setEmail(clientUser.getEmail());
        c1.setPrimary(true);
        clientContactRepository.save(c1);

        ClientContact c2 = new ClientContact();
        c2.setOrganization(otherOrg);
        c2.setUser(otherClient);
        c2.setFullName(otherClient.getFullName());
        c2.setEmail(otherClient.getEmail());
        c2.setPrimary(true);
        clientContactRepository.save(c2);

        String adminToken = signIn("finance.verify@friendship.test", "StrongPass@123");
        String clientToken = signIn("payer@acme.test", "StrongPass@123");
        String otherToken = signIn("other@beta.test", "StrongPass@123");

        // Configure company payment bank / UPI details
        mockMvc.perform(put("/api/settings/organization")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("companyName", "Friendship"),
                                Map.entry("supportEmail", "finance@friendship.local"),
                                Map.entry("defaultTimezone", "Asia/Kolkata"),
                                Map.entry("defaultCurrency", "INR"),
                                Map.entry("paymentBeneficiaryName", "Friendship IT Services Pvt. Ltd."),
                                Map.entry("paymentBankName", "HDFC Bank"),
                                Map.entry("paymentAccountNumber", "50200012345678"),
                                Map.entry("paymentIfscCode", "HDFC0000123"),
                                Map.entry("paymentUpiId", "friendship@hdfcbank"),
                                Map.entry("paymentInstructions", "Include invoice number in remarks.")
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.paymentUpiId").value("friendship@hdfcbank"));

        // Create invoice (grandTotal 265500.00)
        MvcResult invRes = mockMvc.perform(post("/api/billing/invoices")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Retainer Milestone 1",
                                "organizationId", acmeOrg.getId(),
                                "currency", "INR",
                                "items", List.of(Map.of(
                                        "itemName", "Engineering Sprint",
                                        "quantity", 2,
                                        "rateRef", "RATE_DEV_SPRINT",
                                        "discountCode", "VOLUME_10",
                                        "taxCode", "GST_18"
                                ))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long invoiceId = objectMapper.readTree(invRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        // Client portal returns configured company paymentDetails
        mockMvc.perform(get("/api/client/invoices")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentDetails.upiId").value("friendship@hdfcbank"))
                .andExpect(jsonPath("$.paymentDetails.bankName").value("HDFC Bank"))
                .andExpect(jsonPath("$.items[0].capabilities.canSubmitPayment").value(true));

        // Cross-org client cannot submit payment for Acme's invoice
        mockMvc.perform(post("/api/client/invoices/" + invoiceId + "/payments")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 50000,
                                "paymentMethodLabel", "UPI",
                                "referenceNumber", "UTR-UNAUTH-01"
                        ))))
                .andExpect(status().isForbidden());

        // Client submits payment reference -> PENDING_VERIFICATION (invoice remains UNPAID until verified)
        MvcResult subRes = mockMvc.perform(post("/api/client/invoices/" + invoiceId + "/payments")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 265500,
                                "paymentMethodLabel", "NEFT Bank Transfer",
                                "referenceNumber", "UTR-ACME-778899",
                                "notes", "Paid via corporate HDFC netbanking"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("PENDING_VERIFICATION"))
                .andExpect(jsonPath("$.item.referenceNumber").value("UTR-ACME-778899"))
                .andReturn();
        Long paymentId = objectMapper.readTree(subRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        mockMvc.perform(get("/api/billing/invoices/" + invoiceId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.paymentStatus").value("UNPAID"))
                .andExpect(jsonPath("$.item.balanceDue").value(265500.00));

        // Admin verifies submitted payment -> becomes SETTLED with RCPT number & marks invoice PAID
        mockMvc.perform(patch("/api/billing/payments/" + paymentId + "/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "action", "APPROVE",
                                "notes", "Matched in HDFC statement"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("SETTLED"))
                .andExpect(jsonPath("$.item.receiptNumber").value(org.hamcrest.Matchers.startsWith("RCPT-")));

        mockMvc.perform(get("/api/billing/invoices/" + invoiceId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.item.paidAmount").value(265500.00))
                .andExpect(jsonPath("$.item.balanceDue").value(0.00));

        // Client with 0 invoices submits a direct/advance payment -> verified by Admin
        MvcResult directRes = mockMvc.perform(post("/api/client/payments")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 4999,
                                "paymentMethodLabel", "UPI",
                                "referenceNumber", "UTR-ADV-4999",
                                "notes", "Standard website plan booking advance"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("PENDING_VERIFICATION"))
                .andReturn();
        Long directPaymentId = objectMapper.readTree(directRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        mockMvc.perform(patch("/api/billing/payments/" + directPaymentId + "/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "action", "APPROVE"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("SETTLED"))
                .andExpect(jsonPath("$.item.invoiceNumber").value("Direct / Advance Payment"));

        // Self-registered client can submit direct payment immediately without manual org linking
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Self Registered Client",
                                "email", "self.client@newco.test",
                                "password", "StrongPass@123",
                                "department", "NewCo Digital"
                        ))))
                .andExpect(status().isCreated());
        String selfClientToken = signIn("self.client@newco.test", "StrongPass@123");

        mockMvc.perform(post("/api/client/payments")
                        .header("Authorization", "Bearer " + selfClientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 2999,
                                "paymentMethodLabel", "UPI",
                                "referenceNumber", "UTR-SELF-2999"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("PENDING_VERIFICATION"));
    }

    private User createUser(String fullName, String email, String rawPassword, RoleCode roleCode) {
        Role role = roleRepository.findByCode(roleCode)
                .orElseThrow(() -> new IllegalStateException("Role not found: " + roleCode));
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setStatus(UserStatus.ACTIVE);
        Set<Role> roles = new HashSet<>();
        roles.add(role);
        user.setRoles(roles);
        return userRepository.save(user);
    }

    private Organization createOrganization(String name, String billingEmail) {
        Organization org = new Organization();
        org.setName(name);
        org.setBillingEmail(billingEmail);
        org.setIndustry("Technology");
        org.setStatus(OrganizationStatus.ACTIVE);
        return organizationRepository.save(org);
    }

    private String signIn(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("accessToken").asText();
    }
}
