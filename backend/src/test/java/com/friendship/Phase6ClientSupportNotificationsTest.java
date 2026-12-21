package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.ClientContact;
import com.friendship.entity.Invoice;
import com.friendship.entity.InvoiceItem;
import com.friendship.entity.NotificationSetting;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Quotation;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.PortalScope;
import com.friendship.enums.QuotationStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.DeliverableApprovalRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.InvoiceItemRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.NotificationSettingRepository;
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
import com.friendship.service.NotificationService;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase6ClientSupportNotificationsTest {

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
    private NotificationSettingRepository notificationSettingRepository;

    @Autowired
    private NotificationService notificationService;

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
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldEnforceClientIsolationVisibilityCommercialViewsAndApprovals() throws Exception {
        User admin = createUser("Platform Admin", "admin.phase6@friendship.test", "StrongPass@123", RoleCode.SUPER_ADMIN);
        User clientA = createUser("Aarav Client", "aarav.phase6@acme.test", "StrongPass@123", RoleCode.CLIENT);
        User clientB = createUser("Bhavna Client", "bhavna.phase6@beta.test", "StrongPass@123", RoleCode.CLIENT);

        Organization orgA = createOrganization("Acme Manufacturing", "billing@acme.test");
        Organization orgB = createOrganization("Beta Logistics", "billing@beta.test");
        linkClientContact(orgA, clientA, true);
        linkClientContact(orgB, clientB, true);

        String adminToken = signIn("admin.phase6@friendship.test", "StrongPass@123");

        // Create Project A (Org A) and Project B (Org B)
        Long projectAId = createProject(adminToken, "Acme Smart Factory", orgA.getId(), admin.getId(), "SECRET_MARGIN_35_PCT");
        Long projectBId = createProject(adminToken, "Beta Fleet Portal", orgB.getId(), admin.getId(), "BETA_SECRET");

        // Project A milestones: 1 CLIENT_VISIBLE, 1 INTERNAL_ONLY
        Long msA1Id = createMilestone(adminToken, projectAId, "Sensor Telemetry Phase 1", 60, "CLIENT_VISIBLE", "MQTT pipeline", "INTERNAL_QA_ONLY");
        createMilestone(adminToken, projectAId, "Internal Pen-Test Prep", 100, "INTERNAL_ONLY", "Internal prep", "PRIVATE_BENCHMARK");
        createMilestone(adminToken, projectBId, "Beta Route Planner", 40, "CLIENT_VISIBLE", "Beta milestone", "BETA_INTERNAL");

        // Upload docs: A1 CLIENT_VISIBLE, A2 INTERNAL_ONLY, B1 CLIENT_VISIBLE
        byte[] a1Bytes = "Acme Deliverable Spec v1".getBytes(StandardCharsets.UTF_8);
        Long docA1Id = uploadDoc(adminToken, projectAId, "Acme Deliverable Spec", "acme-spec.txt", "CLIENT_VISIBLE", a1Bytes);
        Long docA2Id = uploadDoc(adminToken, projectAId, "Internal Margin Worksheet", "margin-secret.txt", "INTERNAL_ONLY", "Internal only".getBytes(StandardCharsets.UTF_8));
        Long docB1Id = uploadDoc(adminToken, projectBId, "Beta Deliverable", "beta-spec.txt", "CLIENT_VISIBLE", "Beta only".getBytes(StandardCharsets.UTF_8));

        // Seed SENT & DRAFT quotations + ISSUED invoice for Org A and Org B
        createQuotation(orgA, "QUO-2026-6001", "Acme Phase 1 Quote", QuotationStatus.SENT, new BigDecimal("118000.00"));
        createQuotation(orgA, "QUO-2026-6002", "Acme Internal Draft", QuotationStatus.DRAFT, new BigDecimal("50000.00"));
        createInvoiceWithPayment(orgA, "INV-2026-6001", new BigDecimal("100000.00"), new BigDecimal("40000.00"), PaymentStatus.PARTIALLY_PAID);
        createInvoiceWithPayment(orgB, "INV-2026-6002", new BigDecimal("90000.00"), new BigDecimal("90000.00"), PaymentStatus.PAID);

        // Staff creates Deliverable Approval request for Org A
        MvcResult appRes = mockMvc.perform(post("/api/approvals")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "projectId", projectAId,
                                "milestoneId", msA1Id,
                                "title", "Telemetry Pipeline UAT Sign-Off",
                                "category", "MILESTONE_SIGN_OFF",
                                "summary", "Confirm staging sensor dashboard and alerts.",
                                "deliverables", List.of("Dashboard UI", "MQTT Health Endpoint")
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("PENDING"))
                .andReturn();
        Long approvalId = objectMapper.readTree(appRes.getResponse().getContentAsString()).path("item").path("id").asLong();

        // Sign in as clientA
        String clientAToken = signIn("aarav.phase6@acme.test", "StrongPass@123");

        // Dashboard shows Org A only, no internal notes, and unread notification for approval
        MvcResult dashRes = mockMvc.perform(get("/api/client/dashboard")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.organizations.length()").value(1))
                .andExpect(jsonPath("$.projects.length()").value(1))
                .andExpect(jsonPath("$.projects[0].id").value(projectAId))
                .andExpect(jsonPath("$.milestones.length()").value(1))
                .andExpect(jsonPath("$.milestones[0].visibilityScope").value("CLIENT_VISIBLE"))
                .andExpect(jsonPath("$.recentDeliverables.length()").value(1))
                .andExpect(jsonPath("$.recentDeliverables[0].id").value(docA1Id))
                .andExpect(jsonPath("$.summary.unreadNotificationsCount").value(1))
                .andReturn();
        assertThat(dashRes.getResponse().getContentAsString()).doesNotContain("SECRET_MARGIN_35_PCT");
        assertThat(dashRes.getResponse().getContentAsString()).doesNotContain("INTERNAL_QA_ONLY");

        // Project detail & cross-org forbidden check
        mockMvc.perform(get("/api/client/projects/" + projectBId)
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isForbidden());

        // Document isolation & download safety
        mockMvc.perform(get("/api/client/documents")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(docA1Id));

        MvcResult dlRes = mockMvc.perform(get("/api/client/documents/" + docA1Id + "/download")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(dlRes.getResponse().getContentAsByteArray()).isEqualTo(a1Bytes);

        mockMvc.perform(get("/api/client/documents/" + docA2Id + "/download")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/client/documents/" + docB1Id + "/download")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isForbidden());

        // Quotations (SENT visible, DRAFT hidden) & Invoices (org A summary only)
        mockMvc.perform(get("/api/client/quotations")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quotationNumber").value("QUO-2026-6001"));

        mockMvc.perform(get("/api/client/invoices")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.summary.totalInvoiced").value(100000.00))
                .andExpect(jsonPath("$.summary.totalPaid").value(40000.00))
                .andExpect(jsonPath("$.summary.outstandingBalance").value(60000.00));

        // Approval decision rules & confirmation
        mockMvc.perform(post("/api/client/approvals/" + approvalId + "/decision")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "CHANGES_REQUESTED",
                                "comment", "ok"
                        ))))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/client/approvals/" + approvalId + "/decision")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "APPROVED",
                                "comment", "Approved for production rollout."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serverConfirmed").value(true))
                .andExpect(jsonPath("$.item.status").value("APPROVED"));

        // Re-deciding is rejected
        mockMvc.perform(post("/api/client/approvals/" + approvalId + "/decision")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                .andExpect(status().isUnprocessableEntity());

        // Client blocked from admin endpoints
        mockMvc.perform(get("/api/support")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isForbidden());

        // Admin received notification about approval decision
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("scope", "ADMIN"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1))
                .andExpect(jsonPath("$.items[0].category").value("APPROVAL"));
    }

    @Test
    void shouldIsolateSupportMessagesAndManagePortalNotifications() throws Exception {
        User admin = createUser("Support Admin", "support.admin@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        User dev = createUser("Assigned Dev", "dev.support@friendship.test", "StrongPass@123", RoleCode.DEVELOPER);
        User clientA = createUser("Clara Client", "clara@orbita.test", "StrongPass@123", RoleCode.CLIENT);
        User clientB = createUser("Deepak Other", "deepak@zenith.test", "StrongPass@123", RoleCode.CLIENT);

        Organization orgA = createOrganization("Orbita Health", "ops@orbita.test");
        Organization orgB = createOrganization("Zenith Retail", "ops@zenith.test");
        linkClientContact(orgA, clientA, true);
        linkClientContact(orgB, clientB, true);

        String adminToken = signIn("support.admin@friendship.test", "StrongPass@123");
        String clientAToken = signIn("clara@orbita.test", "StrongPass@123");
        String clientBToken = signIn("deepak@zenith.test", "StrongPass@123");

        // Client A opens ticket (including empty optional projectId string like browser form default)
        MvcResult createTicketRes = mockMvc.perform(post("/api/client/support")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "subject", "SSO Callback 500 on staging tenant",
                                "priority", "URGENT",
                                "category", "AUTHENTICATION",
                                "projectId", "",
                                "description", "Signing in from Orbita SSO redirects back with HTTP 500 after consent."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("OPEN"))
                .andExpect(jsonPath("$.item.messages.length()").value(1))
                .andReturn();
        Long ticketId = objectMapper.readTree(createTicketRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        // Admin queue sees summary + assigns ticket to Dev + posts INTERNAL_NOTE + CLIENT_REPLY + status update
        mockMvc.perform(get("/api/support")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.urgentCount").value(1))
                .andExpect(jsonPath("$.items[0].id").value(ticketId));

        mockMvc.perform(post("/api/support/" + ticketId + "/assign")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "assigneeId", dev.getId(),
                                "assignmentNote", "URGENT triage: check OAuth secret rotation"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.assigneeId").value(dev.getId()))
                .andExpect(jsonPath("$.item.internalNotes.length()").value(1));

        mockMvc.perform(post("/api/support/" + ticketId + "/messages")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "messageType", "INTERNAL_NOTE",
                                "message", "Root cause: expired client secret in Vault slot #2."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.internalNotes.length()").value(2));

        mockMvc.perform(post("/api/support/" + ticketId + "/messages")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "messageType", "CLIENT_REPLY",
                                "message", "We rotated the SSO configuration. Please re-test sign-in now."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.clientMessages.length()").value(2));

        mockMvc.perform(patch("/api/support/" + ticketId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "WAITING_ON_CLIENT",
                                "priority", "HIGH"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("WAITING_ON_CLIENT"));

        // Client A sees ONLY CLIENT_VISIBLE messages (2 messages), NEVER INTERNAL_NOTE content!
        MvcResult clientTicketRes = mockMvc.perform(get("/api/client/support/" + ticketId)
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.messages.length()").value(2))
                .andReturn();
        String clientTicketBody = clientTicketRes.getResponse().getContentAsString();
        assertThat(clientTicketBody).doesNotContain("Vault slot #2");
        assertThat(clientTicketBody).doesNotContain("OAuth secret rotation");

        // Cross-org client B is forbidden from viewing or replying to Org A ticket
        mockMvc.perform(get("/api/client/support/" + ticketId)
                        .header("Authorization", "Bearer " + clientBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/client/support/" + ticketId + "/replies")
                        .header("Authorization", "Bearer " + clientBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("message", "Hijack reply"))))
                .andExpect(status().isForbidden());

        // Client A replies -> status reopens to OPEN
        mockMvc.perform(post("/api/client/support/" + ticketId + "/replies")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "message", "Tested again and SSO sign-in now works cleanly."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.status").value("OPEN"))
                .andExpect(jsonPath("$.item.messages.length()").value(3));

        // Client A notifications: 2 unread (staff client-reply + status change), NOT internal note
        mockMvc.perform(get("/api/client/notifications/unread-count")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2));

        MvcResult notifListRes = mockMvc.perform(get("/api/client/notifications")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2))
                .andReturn();
        Long firstNotifId = objectMapper.readTree(notifListRes.getResponse().getContentAsString())
                .path("items").get(0).path("id").asLong();

        // Client B cannot mark Client A notification read
        mockMvc.perform(patch("/api/client/notifications/" + firstNotifId + "/read")
                        .header("Authorization", "Bearer " + clientBToken))
                .andExpect(status().isForbidden());

        // Client A opens ticket with non-numeric free-text project reference (succeeds 201 and preserves text)
        mockMvc.perform(post("/api/client/support")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "subject", "Free-text project reference ticket",
                                "priority", "LOW",
                                "projectId", "Custom Website Build",
                                "description", "Testing free-text project reference handling cleanly."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.description").value(
                        "Project Reference: Custom Website Build\n\nTesting free-text project reference handling cleanly."));

        // Client A opens ticket with unmatched numeric project reference (falls back cleanly instead of 404)
        mockMvc.perform(post("/api/client/support")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "subject", "Numeric project reference ticket",
                                "priority", "LOW",
                                "projectId", "999999",
                                "description", "Testing numeric project reference fallback cleanly."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.description").value(
                        "Project Reference: 999999\n\nTesting numeric project reference fallback cleanly."));

        // Client A marks one read then marks all read
        mockMvc.perform(patch("/api/client/notifications/" + firstNotifId + "/read")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.isRead").value(true));

        mockMvc.perform(post("/api/client/notifications/mark-all-read")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updated").value(1));

        mockMvc.perform(get("/api/client/notifications/unread-count")
                        .header("Authorization", "Bearer " + clientAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        // Client profile update
        mockMvc.perform(put("/api/client/profile")
                        .header("Authorization", "Bearer " + clientAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "contactName", "Clara Menon",
                                "phone", "+91-9900011223",
                                "notifySupportReplies", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contactName").value("Clara Menon"))
                .andExpect(jsonPath("$.preferences.notifySupportReplies").value(false));
    }

    @Test
    void shouldAllowAdminToRequestRemainingPaymentAndClientToViewAdvanceAndPayRemaining() throws Exception {
        User admin = createUser("Finance Admin", "finadmin.phase6@friendship.test", "StrongPass@123", RoleCode.SUPER_ADMIN);
        User clientUser = createUser("Rhea Client", "rhea.phase6@portal.test", "StrongPass@123", RoleCode.CLIENT);

        Organization org = createOrganization("Portal Client Org", "rhea@portal.test");
        linkClientContact(org, clientUser, true);

        String adminToken = signIn("finadmin.phase6@friendship.test", "StrongPass@123");
        String clientToken = signIn("rhea.phase6@portal.test", "StrongPass@123");

        // Create project with 50,000 budget and record 25,000 advance payment
        MvcResult projRes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Portal Demo Website",
                                "organizationId", org.getId(),
                                "ownerId", admin.getId(),
                                "status", "ACTIVE",
                                "budgetAmount", 50000,
                                "currency", "INR"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long projectId = objectMapper.readTree(projRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        Payment advance = new Payment();
        advance.setOrganization(org);
        advance.setProject(projectRepository.findById(projectId).orElseThrow());
        advance.setReceiptNumber("RCPT-ADV-6001");
        advance.setReferenceNumber("UPI-ADV-6001");
        advance.setPaidAt(Instant.now());
        advance.setAmount(new BigDecimal("25000.00"));
        advance.setCurrency("INR");
        advance.setMethodLabel("UPI");
        advance.setStatus("SETTLED");
        paymentRepository.save(advance);

        // Admin requests remaining payment and optionally issues an invoice for the remaining balance
        mockMvc.perform(post("/api/projects/" + projectId + "/request-payment")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "note", "Please clear the remaining 50% balance.",
                                "issueInvoice", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.budgetAmount").value(50000.00))
                .andExpect(jsonPath("$.advancePaidAmount").value(25000.00))
                .andExpect(jsonPath("$.remainingAmount").value(25000.00))
                .andExpect(jsonPath("$.invoiceNumber").isNotEmpty());

        // Client notifications contain the remaining payment request pointing to project billing
        MvcResult notifRes = mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andReturn();
        String notifBody = notifRes.getResponse().getContentAsString();
        assertThat(notifBody).contains("Remaining payment due — Portal Demo Website");
        assertThat(notifBody).contains("/client/billing?tab=invoices&projectId=" + projectId);

        // Client invoices endpoint exposes projectBalances with advancePaid=25,000 and remaining=25,000
        mockMvc.perform(get("/api/client/invoices")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projectBalances.length()").value(1))
                .andExpect(jsonPath("$.projectBalances[0].projectName").value("Portal Demo Website"))
                .andExpect(jsonPath("$.projectBalances[0].budgetAmount").value(50000.00))
                .andExpect(jsonPath("$.projectBalances[0].advancePaidAmount").value(25000.00))
                .andExpect(jsonPath("$.projectBalances[0].remainingAmount").value(25000.00))
                .andExpect(jsonPath("$.payments[0].projectName").value("Portal Demo Website"));

        // Client submits remaining 25,000 payment reference directly against the project
        mockMvc.perform(post("/api/client/payments")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "projectId", projectId,
                                "amount", 25000.00,
                                "paymentMethodLabel", "UPI",
                                "referenceNumber", "UTR-REM-6002",
                                "notes", "Remaining 50% balance"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.projectId").value(projectId))
                .andExpect(jsonPath("$.item.status").value("PENDING_VERIFICATION"));
    }

    @Test
    void shouldEnforceNotificationPoliciesEscalationsClientAlertsAndJwtSecurity() throws Exception {
        User admin = createUser("Policy Admin", "policy.admin@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        User clientUser = createUser("Policy Client", "policy.client@acme.test", "StrongPass@123", RoleCode.CLIENT);
        User inactiveUser = createUser("Inactive User", "inactive@acme.test", "StrongPass@123", RoleCode.EMPLOYEE);
        inactiveUser.setStatus(UserStatus.INACTIVE);
        userRepository.save(inactiveUser);

        Organization org = createOrganization("Policy Acme", "policy@acme.test");
        linkClientContact(org, clientUser, true);

        String adminToken = signIn("policy.admin@friendship.test", "StrongPass@123");
        String clientToken = signIn("policy.client@acme.test", "StrongPass@123");

        try {
            // 1. JWT authentication & authorization checks
            mockMvc.perform(get("/api/notifications")).andExpect(status().isUnauthorized());
            mockMvc.perform(get("/api/notifications/unread-count")).andExpect(status().isUnauthorized());
            mockMvc.perform(put("/api/settings/notifications")
                            .header("Authorization", "Bearer " + clientToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"digestFrequency\":\"DAILY\"}"))
                    .andExpect(status().isForbidden());

            // 2. Notification policy ENABLED: all severities & event categories work
            mockMvc.perform(put("/api/settings/notifications")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "digestFrequency", "DAILY",
                                    "enableEmailNotifications", true,
                                    "enableInAppNotifications", true,
                                    "notifyOnNewEnquiry", true,
                                    "notifyOnQuotationApproval", true,
                                    "notifyOnSupportEscalation", true,
                                    "notifyOnInvoiceOverdue", true
                            ))))
                    .andExpect(status().isOk());

            for (NotificationSeverity sev : NotificationSeverity.values()) {
                notificationService.notifyUser(
                        admin,
                        PortalScope.ADMIN,
                        "Support ticket escalation [" + sev.name() + "]",
                        "Severity verification",
                        "SUPPORT",
                        sev,
                        "SUPPORT_TICKET",
                        101L,
                        "/admin/support/101",
                        "Open"
                );
            }
            mockMvc.perform(get("/api/notifications")
                            .header("Authorization", "Bearer " + adminToken)
                            .param("scope", "ADMIN"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.unreadCount").value(4));

            // 3. Support escalation policy DISABLED: CRITICAL & WARNING SUPPORT admin alerts suppressed, INFO still delivered
            mockMvc.perform(put("/api/settings/notifications")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "digestFrequency", "DAILY",
                                    "enableInAppNotifications", true,
                                    "notifyOnSupportEscalation", false,
                                    "notifyOnNewEnquiry", false
                            ))))
                    .andExpect(status().isOk());

            notificationRepository.deleteAll();
            notificationService.notifyUser(admin, PortalScope.ADMIN, "Critical outage", "Critical", "SUPPORT", NotificationSeverity.CRITICAL, "SUPPORT_TICKET", 1L, "/admin/support/1", "Open");
            notificationService.notifyUser(admin, PortalScope.ADMIN, "Warning spike", "Warning", "SUPPORT", NotificationSeverity.WARNING, "SUPPORT_TICKET", 2L, "/admin/support/2", "Open");
            notificationService.notifyUser(admin, PortalScope.ADMIN, "New enquiry", "Lead", "ENQUIRY", NotificationSeverity.INFO, "ENQUIRY", 3L, "/admin/crm/enquiries", "View");
            notificationService.notifyUser(admin, PortalScope.ADMIN, "Routine support update", "Info", "SUPPORT", NotificationSeverity.INFO, "SUPPORT_TICKET", 4L, "/admin/support/4", "Open");

            mockMvc.perform(get("/api/notifications")
                            .header("Authorization", "Bearer " + adminToken)
                            .param("scope", "ADMIN"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.unreadCount").value(1))
                    .andExpect(jsonPath("$.items[0].title").value("Routine support update"));

            // 4. Organization client notifications & support ticket metadata updates still reach Client Portal
            MvcResult ticketRes = mockMvc.perform(post("/api/client/support")
                            .header("Authorization", "Bearer " + clientToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "subject", "Notification metadata verification ticket",
                                    "priority", "MEDIUM",
                                    "description", "Verifying metadata updates trigger client notifications."
                            ))))
                    .andExpect(status().isCreated())
                    .andReturn();
            Long ticketId = objectMapper.readTree(ticketRes.getResponse().getContentAsString())
                    .path("item").path("id").asLong();

            mockMvc.perform(patch("/api/support/" + ticketId)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "status", "RESOLVED",
                                    "priority", "URGENT"
                            ))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.item.status").value("RESOLVED"))
                    .andExpect(jsonPath("$.item.priority").value("URGENT"));

            mockMvc.perform(get("/api/notifications")
                            .header("Authorization", "Bearer " + clientToken)
                            .param("scope", "CLIENT"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.unreadCount").value(1))
                    .andExpect(jsonPath("$.items[0].category").value("SUPPORT"));

            // 5. Global in-app notifications DISABLED: suppresses new alerts cleanly
            mockMvc.perform(put("/api/settings/notifications")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "digestFrequency", "DAILY",
                                    "enableInAppNotifications", false
                            ))))
                    .andExpect(status().isOk());

            notificationService.notifyOrganizationClients(org.getId(), "Should be suppressed", "Policy off", "BILLING", NotificationSeverity.INFO, "INVOICE", 1L, "/client/billing", "Pay");
            mockMvc.perform(get("/api/notifications/unread-count")
                            .header("Authorization", "Bearer " + clientToken)
                            .param("scope", "CLIENT"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.unreadCount").value(1));

            // 6. Failure & null-safety handling: null/inactive recipients and missing notification id
            notificationService.notifyUser(null, PortalScope.ADMIN, null, "Ignored", null, null, null, null, null, null);
            notificationService.notifyUser(inactiveUser, PortalScope.EMPLOYEE, "Ignored", "Inactive", "TASK", NotificationSeverity.INFO, "TASK", 1L, "/employee/tasks", "View");
            mockMvc.perform(patch("/api/notifications/999999/read")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound());
        } finally {
            NotificationSetting restored = notificationSettingRepository.findById(1L).orElseGet(NotificationSetting::new);
            restored.setId(1L);
            restored.setEnableEmailNotifications(true);
            restored.setEnableInAppNotifications(true);
            restored.setNotifyOnNewEnquiry(true);
            restored.setNotifyOnQuotationApproval(true);
            restored.setNotifyOnSupportEscalation(true);
            restored.setNotifyOnInvoiceOverdue(true);
            notificationSettingRepository.save(restored);
        }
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

    private void linkClientContact(Organization org, User user, boolean primary) {
        ClientContact contact = new ClientContact();
        contact.setOrganization(org);
        contact.setUser(user);
        contact.setFullName(user.getFullName());
        contact.setEmail(user.getEmail());
        contact.setPrimary(primary);
        clientContactRepository.save(contact);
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

    private Long createProject(String token, String name, Long orgId, Long ownerId, String internalNotes) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "organizationId", orgId,
                                "ownerId", ownerId,
                                "status", "ACTIVE",
                                "summary", "Client portal engagement summary",
                                "internalNotes", internalNotes
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("item").path("id").asLong();
    }

    private Long createMilestone(
            String token,
            Long projectId,
            String title,
            int progress,
            String visibilityScope,
            String summary,
            String internalNotes
    ) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/projects/" + projectId + "/milestones")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", title,
                                "status", progress == 100 ? "COMPLETED" : "IN_PROGRESS",
                                "progressPercent", progress,
                                "visibilityScope", visibilityScope,
                                "deliverableSummary", summary,
                                "internalNotes", internalNotes
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("item").path("id").asLong();
    }

    private Long uploadDoc(
            String token,
            Long projectId,
            String title,
            String filename,
            String visibilityScope,
            byte[] content
    ) throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", filename, "text/plain", content);
        MvcResult res = mockMvc.perform(multipart("/api/documents/upload")
                        .file(file)
                        .param("projectId", String.valueOf(projectId))
                        .param("title", title)
                        .param("category", "DELIVERABLE")
                        .param("visibilityScope", visibilityScope)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("item").path("id").asLong();
    }

    private void createQuotation(
            Organization org,
            String number,
            String title,
            QuotationStatus status,
            BigDecimal grandTotal
    ) {
        Quotation q = new Quotation();
        q.setOrganization(org);
        q.setQuotationNumber(number);
        q.setTitle(title);
        q.setStatus(status);
        q.setSubtotal(grandTotal);
        q.setGrandTotal(grandTotal);
        q.setBalance(grandTotal);
        q.setIssueDate(LocalDate.now());
        quotationRepository.save(q);
    }

    private void createInvoiceWithPayment(
            Organization org,
            String number,
            BigDecimal grandTotal,
            BigDecimal paidAmount,
            PaymentStatus status
    ) {
        Invoice inv = new Invoice();
        inv.setOrganization(org);
        inv.setInvoiceNumber(number);
        inv.setTitle("Implementation Milestone Invoice");
        inv.setIssueDate(LocalDate.now().minusDays(5));
        inv.setDueDate(LocalDate.now().plusDays(10));
        inv.setSubtotal(grandTotal);
        inv.setGrandTotal(grandTotal);
        inv.setPaidAmount(paidAmount);
        inv.setBalanceDue(grandTotal.subtract(paidAmount));
        inv.setPaymentStatus(status);
        Invoice saved = invoiceRepository.save(inv);

        InvoiceItem item = new InvoiceItem();
        item.setInvoice(saved);
        item.setSortOrder(1);
        item.setItemName("Platform Delivery Milestone");
        item.setQuantity(BigDecimal.ONE);
        item.setUnitPrice(grandTotal);
        item.setLineSubtotal(grandTotal);
        item.setLineTotal(grandTotal);
        invoiceItemRepository.save(item);

        if (paidAmount.compareTo(BigDecimal.ZERO) > 0) {
            Payment payment = new Payment();
            payment.setInvoice(saved);
            payment.setOrganization(org);
            payment.setReceiptNumber("RCPT-" + number);
            payment.setReferenceNumber("TXN-" + number);
            payment.setPaidAt(Instant.now());
            payment.setAmount(paidAmount);
            payment.setCurrency("INR");
            payment.setMethodLabel("NEFT Bank Transfer");
            payment.setStatus("SETTLED");
            paymentRepository.save(payment);
        }
    }
}
