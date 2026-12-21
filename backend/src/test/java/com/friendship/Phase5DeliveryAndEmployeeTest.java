package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskCommentRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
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
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase5DeliveryAndEmployeeTest {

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
    private PaymentRepository paymentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        taskActivityRepository.deleteAll();
        taskCommentRepository.deleteAll();
        taskRepository.deleteAll();
        documentRepository.deleteAll();
        projectActivityRepository.deleteAll();
        milestoneRepository.deleteAll();
        projectMemberRepository.deleteAll();
        paymentRepository.deleteAll();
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
    void shouldManageProjectsMilestonesAndDocumentsWithVisibilityAndStorageSafety() throws Exception {
        createUser("Admin User", "admin.phase5@friendship.test", "StrongPass@123", RoleCode.SUPER_ADMIN);
        User devUser = createUser("Dev Lead", "dev.phase5@friendship.test", "StrongPass@123", RoleCode.DEVELOPER);
        Organization clientOrg = createClientOrganization("Apex Robotics", "apex.phase5@client.test");

        String adminToken = loginAndGetAccessToken("admin.phase5@friendship.test", "StrongPass@123");

        String projectPayload = objectMapper.writeValueAsString(Map.ofEntries(
                Map.entry("name", "Apex Factory Automation Portal"),
                Map.entry("organizationId", clientOrg.getId()),
                Map.entry("ownerId", devUser.getId()),
                Map.entry("status", "ACTIVE"),
                Map.entry("startDate", LocalDate.now().minusDays(5).toString()),
                Map.entry("targetEndDate", LocalDate.now().plusDays(45).toString()),
                Map.entry("budgetAmount", 50000.00),
                Map.entry("currency", "INR"),
                Map.entry("summary", "Deliver telemetry dashboard and workflow engine"),
                Map.entry("internalNotes", "Margin buffer 18%"),
                Map.entry("memberUserIds", List.of(devUser.getId()))
        ));

        MvcResult projectRes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(projectPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.code").isNotEmpty())
                .andExpect(jsonPath("$.item.progressPercent").value(0))
                .andExpect(jsonPath("$.item.team[0].userId").value(devUser.getId()))
                .andReturn();

        Long projectId = objectMapper.readTree(projectRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        // Record a settled direct advance payment (₹25,000 against ₹50,000 budget)
        Payment advancePayment = new Payment();
        advancePayment.setReceiptNumber("RCPT-PHASE5-ADV-1");
        advancePayment.setReferenceNumber("UTR-ADV-5001");
        advancePayment.setOrganization(clientOrg);
        advancePayment.setPaidAt(Instant.now());
        advancePayment.setAmount(new BigDecimal("25000.00"));
        advancePayment.setCurrency("INR");
        advancePayment.setMethodLabel("UPI");
        advancePayment.setStatus("SETTLED");
        paymentRepository.save(advancePayment);

        // Create two milestones: 50% CLIENT_VISIBLE + 100% INTERNAL_ONLY -> avg 75%
        MvcResult m1Res = mockMvc.perform(post("/api/projects/" + projectId + "/milestones")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Architecture & Schema Sign-Off",
                                "status", "IN_PROGRESS",
                                "dueDate", LocalDate.now().plusDays(7).toString(),
                                "progressPercent", 50,
                                "visibilityScope", "CLIENT_VISIBLE",
                                "deliverableSummary", "ERD and OpenAPI contract"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.progressPercent").value(50))
                .andReturn();
        Long m1Id = objectMapper.readTree(m1Res.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        mockMvc.perform(post("/api/projects/" + projectId + "/milestones")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Internal Load Benchmark",
                                "status", "COMPLETED",
                                "dueDate", LocalDate.now().plusDays(14).toString(),
                                "progressPercent", 100,
                                "visibilityScope", "INTERNAL_ONLY",
                                "internalNotes", "QA internal suite"
                        ))))
                .andExpect(status().isCreated());

        // Project detail reflects recomputed 75% progress, ₹50,000 budget, ₹25,000 advance paid, and ₹25,000 remaining
        mockMvc.perform(get("/api/projects/" + projectId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.progressPercent").value(75))
                .andExpect(jsonPath("$.item.budgetAmount").value(50000.0))
                .andExpect(jsonPath("$.item.advancePaidAmount").value(25000.0))
                .andExpect(jsonPath("$.item.paidAmount").value(25000.0))
                .andExpect(jsonPath("$.item.remainingAmount").value(25000.0));

        mockMvc.perform(get("/api/projects")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].budgetAmount").value(50000.0))
                .andExpect(jsonPath("$.items[0].advancePaidAmount").value(25000.0))
                .andExpect(jsonPath("$.items[0].remainingAmount").value(25000.0));

        // Visibility partitioned milestones
        mockMvc.perform(get("/api/projects/" + projectId + "/milestones")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.clientVisibleItems.length()").value(1))
                .andExpect(jsonPath("$.internalOnlyItems.length()").value(1));

        // Update M1 to COMPLETED -> project progress becomes 100%
        mockMvc.perform(patch("/api/projects/" + projectId + "/milestones/" + m1Id)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Architecture & Schema Sign-Off",
                                "status", "COMPLETED",
                                "progressPercent", 100,
                                "visibilityScope", "CLIENT_VISIBLE"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("COMPLETED"));

        mockMvc.perform(get("/api/projects/" + projectId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.progressPercent").value(100));

        // Register document metadata & toggle visibility
        MvcResult metaDocRes = mockMvc.perform(post("/api/documents")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "projectId", projectId,
                                "milestoneId", m1Id,
                                "title", "System Architecture Blueprint",
                                "fileName", "architecture-v1.pdf",
                                "category", "ARCHITECTURE",
                                "visibilityScope", "INTERNAL_ONLY"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.visibilityScope").value("INTERNAL_ONLY"))
                .andReturn();
        Long metaDocId = objectMapper.readTree(metaDocRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        mockMvc.perform(patch("/api/documents/" + metaDocId + "/visibility")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("visibilityScope", "CLIENT_VISIBLE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.visibilityScope").value("CLIENT_VISIBLE"));

        // Upload real multipart file & download it back
        byte[] contentBytes = "Friendship Delivery Spec v1\nSafe Payload".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile multipartFile = new MockMultipartFile(
                "file",
                "../../delivery-spec.txt",
                "text/plain",
                contentBytes
        );

        MvcResult uploadRes = mockMvc.perform(multipart("/api/documents/upload")
                        .file(multipartFile)
                        .param("projectId", String.valueOf(projectId))
                        .param("title", "Delivery Spec Text")
                        .param("category", "SPECIFICATION")
                        .param("visibilityScope", "CLIENT_VISIBLE")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.fileName").value("delivery-spec.txt"))
                .andReturn();

        Long uploadedDocId = objectMapper.readTree(uploadRes.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        MvcResult downloadRes = mockMvc.perform(get("/api/documents/" + uploadedDocId + "/download")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, org.hamcrest.Matchers.containsString("delivery-spec.txt")))
                .andReturn();
        assertThat(downloadRes.getResponse().getContentAsByteArray()).isEqualTo(contentBytes);

        // Verify path traversal storageKey rejection
        Project persistedProject = projectRepository.findByIdAndDeletedAtIsNull(projectId).orElseThrow();
        DocumentRecord badDoc = new DocumentRecord();
        badDoc.setProject(persistedProject);
        badDoc.setTitle("Traversal Probe");
        badDoc.setFileName("secret.txt");
        badDoc.setStorageKey("../../outside-root/secret.txt");
        badDoc.setVisibilityScope(VisibilityScope.INTERNAL_ONLY);
        badDoc = documentRepository.save(badDoc);

        mockMvc.perform(get("/api/documents/" + badDoc.getId() + "/download")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldManageTasksTeamDirectoryAndEnforceEmployeeWorkspaceIsolation() throws Exception {
        createUser("Project Manager", "pm.phase5@friendship.test", "StrongPass@123", RoleCode.PROJECT_MANAGER);
        createUser("System Admin", "sysadmin.phase5@friendship.test", "StrongPass@123", RoleCode.SUPER_ADMIN);
        User empA = createUser("Alice Employee", "alice.emp@friendship.test", "StrongPass@123", RoleCode.EMPLOYEE);
        User empB = createUser("Bob Employee", "bob.emp@friendship.test", "StrongPass@123", RoleCode.EMPLOYEE);
        User clientUser = createUser("Client Viewer", "client.viewer@friendship.test", "StrongPass@123", RoleCode.CLIENT);

        Organization clientOrg = createClientOrganization("Nova Logistics", "nova.phase5@client.test");

        String sysAdminToken = loginAndGetAccessToken("sysadmin.phase5@friendship.test", "StrongPass@123");
        String pmToken = loginAndGetAccessToken("pm.phase5@friendship.test", "StrongPass@123");

        // Team Directory automatically backfills internal staff users without explicit /api/team upserts, while excluding CLIENT users
        mockMvc.perform(get("/api/team")
                        .header("Authorization", "Bearer " + sysAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(4))
                .andExpect(jsonPath("$.capabilities.canManageTeam").value(true));

        // Upsert team directory entry for Alice
        mockMvc.perform(post("/api/team")
                        .header("Authorization", "Bearer " + sysAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "userId", empA.getId(),
                                "employeeCode", "FS-201",
                                "designation", "Full Stack Engineer",
                                "department", "Engineering",
                                "location", "Bengaluru",
                                "availabilityStatus", "AVAILABLE",
                                "skills", List.of("Java", "Spring Boot", "React")
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.employeeCode").value("FS-201"));

        mockMvc.perform(get("/api/team")
                        .header("Authorization", "Bearer " + pmToken)
                        .param("department", "Engineering"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1));

        // Skill search works in Team Directory
        mockMvc.perform(get("/api/team")
                        .header("Authorization", "Bearer " + pmToken)
                        .param("search", "Spring Boot"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].employeeCode").value("FS-201"));

        // Create Project A (assigned to empA) and Project B (assigned only to empB)
        MvcResult projARes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + pmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Nova Dispatch Web App",
                                "organizationId", clientOrg.getId(),
                                "status", "ACTIVE",
                                "memberUserIds", List.of(empA.getId())
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long projectAId = objectMapper.readTree(projARes.getResponse().getContentAsString()).path("item").path("id").asLong();

        MvcResult projBRes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + pmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Nova Secret Billing Engine",
                                "organizationId", clientOrg.getId(),
                                "status", "ACTIVE",
                                "memberUserIds", List.of(empB.getId())
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long projectBId = objectMapper.readTree(projBRes.getResponse().getContentAsString()).path("item").path("id").asLong();

        // Create Task 1 (empA) and Task 2 (empB)
        MvcResult task1Res = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + pmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Implement Shipment Webhook",
                                "description", "Verify signature header and persist webhook event",
                                "status", "TODO",
                                "priority", "HIGH",
                                "projectId", projectAId,
                                "assigneeId", empA.getId(),
                                "dueDate", LocalDate.now().plusDays(3).toString()
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.title").value("Implement Shipment Webhook"))
                .andReturn();
        Long task1Id = objectMapper.readTree(task1Res.getResponse().getContentAsString()).path("item").path("id").asLong();

        MvcResult task2Res = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + pmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Reconcile Ledger Invoices",
                                "status", "TODO",
                                "priority", "URGENT",
                                "projectId", projectBId,
                                "assigneeId", empB.getId(),
                                "dueDate", LocalDate.now().minusDays(1).toString()
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long task2Id = objectMapper.readTree(task2Res.getResponse().getContentAsString()).path("item").path("id").asLong();

        // Patch task 1 to BLOCKED and add comment via admin/PM API
        mockMvc.perform(patch("/api/tasks/" + task1Id)
                        .header("Authorization", "Bearer " + pmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "BLOCKED",
                                "blockedReason", "Waiting on sandbox secret key"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("BLOCKED"));

        mockMvc.perform(post("/api/tasks/" + task1Id + "/comments")
                        .header("Authorization", "Bearer " + pmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "body", "Shared staging credentials in vault.",
                                "visibility", "INTERNAL_ONLY"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.comments.length()").value(1));

        // Authenticate as Alice (EMPLOYEE) and verify workspace + isolation
        String empAToken = loginAndGetAccessToken("alice.emp@friendship.test", "StrongPass@123");

        mockMvc.perform(get("/api/employee/dashboard")
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.activeProjectsCount").value(1))
                .andExpect(jsonPath("$.summary.openTasksCount").value(1));

        mockMvc.perform(get("/api/employee/projects")
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(projectAId))
                .andExpect(jsonPath("$.items[0].budgetAmount").doesNotExist())
                .andExpect(jsonPath("$.items[0].paidAmount").doesNotExist())
                .andExpect(jsonPath("$.items[0].remainingAmount").doesNotExist());

        mockMvc.perform(get("/api/employee/projects/" + projectBId)
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/employee/tasks")
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(task1Id));

        mockMvc.perform(get("/api/employee/tasks/" + task2Id)
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/employee/tasks/" + task1Id)
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "IN_PROGRESS",
                                "note", "Secret received, starting implementation"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("IN_PROGRESS"));

        mockMvc.perform(post("/api/employee/tasks/" + task1Id + "/comments")
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "body", "Webhook endpoint tests passing locally."
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.comments.length()").value(2));

        // Attendance check-in & check-out
        mockMvc.perform(post("/api/employee/attendance")
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("action", "CHECK_IN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.currentStatus").value("CHECKED_IN"))
                .andExpect(jsonPath("$.items[0].checkInAt").isNotEmpty());

        mockMvc.perform(post("/api/employee/attendance")
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("action", "CHECK_OUT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.currentStatus").value("CHECKED_OUT"))
                .andExpect(jsonPath("$.items[0].checkOutAt").isNotEmpty());

        // Leave submission & listing
        mockMvc.perform(post("/api/employee/leave")
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "leaveType", "ANNUAL",
                                "startDate", LocalDate.now().plusDays(10).toString(),
                                "endDate", LocalDate.now().plusDays(11).toString(),
                                "reason", "Family travel out of station"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.leaveType").value("ANNUAL"));

        mockMvc.perform(get("/api/employee/leave")
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1));

        // Employee profile update
        mockMvc.perform(put("/api/employee/profile")
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "phone", "+91-9880011223",
                                "location", "Remote - Bengaluru",
                                "notifyTaskAssignments", true,
                                "notifyDailyDigest", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("+91-9880011223"))
                .andExpect(jsonPath("$.preferences.notifyDailyDigest").value(false));

        // Employee cannot create org-wide projects
        mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("name", "Unauthorized Project"))))
                .andExpect(status().isForbidden());

        // Client user cannot access employee workspace or staff tasks
        String clientToken = loginAndGetAccessToken(clientUser.getEmail(), "StrongPass@123");
        mockMvc.perform(get("/api/employee/dashboard")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/tasks")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden());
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

    private Organization createClientOrganization(String name, String email) {
        Organization org = new Organization();
        org.setName(name);
        org.setBillingEmail(email);
        org.setStatus(OrganizationStatus.ACTIVE);
        org.setIndustry("Technology");
        return organizationRepository.save(org);
    }

    private String loginAndGetAccessToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.path("accessToken").asText();
    }
}
