package com.friendship;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.Organization;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.DeliverableApprovalRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskCommentRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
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
class Phase11RbacScopingTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private TaskActivityRepository taskActivityRepository;
    @Autowired private TaskCommentRepository taskCommentRepository;
    @Autowired private TaskRepository taskRepository;
    @Autowired private DocumentRecordRepository documentRepository;
    @Autowired private ProjectActivityRepository projectActivityRepository;
    @Autowired private DeliverableApprovalRepository approvalRepository;
    @Autowired private MilestoneRepository milestoneRepository;
    @Autowired private ProjectMemberRepository projectMemberRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private LeaveRequestRepository leaveRequestRepository;
    @Autowired private AttendanceRecordRepository attendanceRecordRepository;
    @Autowired private EmployeeProfileRepository employeeProfileRepository;
    @Autowired private QuotationVersionRepository quotationVersionRepository;
    @Autowired private QuotationRepository quotationRepository;
    @Autowired private ContractRepository contractRepository;
    @Autowired private ClientContactRepository clientContactRepository;
    @Autowired private OrganizationRepository organizationRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        cleanDatabase();
    }

    @org.junit.jupiter.api.AfterEach
    void tearDown() {
        cleanDatabase();
    }

    private void cleanDatabase() {
        authRateLimitFilter.clearAllBuckets();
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
    void enforcesHorizontalProjectIsolationAndTaskWorkflowTransitions() throws Exception {
        createUser("Company Admin", "admin.rbac@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        createUser("PM Alpha", "pma.rbac@friendship.test", "StrongPass@123", RoleCode.PROJECT_MANAGER);
        createUser("PM Beta", "pmb.rbac@friendship.test", "StrongPass@123", RoleCode.PROJECT_MANAGER);
        User empA = createUser("Emp Alpha", "empa.rbac@friendship.test", "StrongPass@123", RoleCode.EMPLOYEE);
        User empB = createUser("Emp Beta", "empb.rbac@friendship.test", "StrongPass@123", RoleCode.EMPLOYEE);

        Organization org = new Organization();
        org.setName("Kinetix Commerce");
        org.setBillingEmail("billing@kinetix.test");
        org.setStatus(OrganizationStatus.ACTIVE);
        org.setIndustry("E-Commerce");
        org = organizationRepository.save(org);

        // Unauthenticated requests must be 401
        mockMvc.perform(get("/api/projects")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/employee/tasks")).andExpect(status().isUnauthorized());

        String adminToken = login("admin.rbac@friendship.test", "StrongPass@123");
        String pmAToken = login("pma.rbac@friendship.test", "StrongPass@123");
        String pmBToken = login("pmb.rbac@friendship.test", "StrongPass@123");
        String empAToken = login("empa.rbac@friendship.test", "StrongPass@123");

        // PM A creates Project A and Task A
        MvcResult projARes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + pmAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Project Alpha",
                                "organizationId", org.getId(),
                                "status", "ACTIVE",
                                "memberUserIds", List.of(empA.getId())
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long projAId = objectMapper.readTree(projARes.getResponse().getContentAsString()).path("item").path("id").asLong();

        MvcResult projBRes = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + pmBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Project Beta",
                                "organizationId", org.getId(),
                                "status", "ACTIVE",
                                "memberUserIds", List.of(empB.getId())
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long projBId = objectMapper.readTree(projBRes.getResponse().getContentAsString()).path("item").path("id").asLong();

        MvcResult taskARes = mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + pmAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Build Checkout UI",
                                "projectId", projAId,
                                "assigneeId", empA.getId(),
                                "priority", "HIGH",
                                "dueDate", LocalDate.now().plusDays(5).toString()
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long taskAId = objectMapper.readTree(taskARes.getResponse().getContentAsString()).path("item").path("id").asLong();

        mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + pmBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Build Ledger API",
                                "projectId", projBId,
                                "assigneeId", empB.getId()
                        ))))
                .andExpect(status().isCreated());

        // Horizontal isolation: PM B only sees Project Beta & Task Beta, and gets 403 on Project Alpha / Task Alpha
        mockMvc.perform(get("/api/projects").header("Authorization", "Bearer " + pmBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(projBId));

        mockMvc.perform(get("/api/projects/" + projAId).header("Authorization", "Bearer " + pmBToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + pmBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1));

        mockMvc.perform(get("/api/tasks/" + taskAId).header("Authorization", "Bearer " + pmBToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + pmBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Injected Task",
                                "projectId", projAId
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/approvals")
                        .header("Authorization", "Bearer " + pmBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "projectId", projAId,
                                "title", "Cross-PM Approval"
                        ))))
                .andExpect(status().isForbidden());

        // Admin sees all projects and all tasks
        mockMvc.perform(get("/api/projects").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2));

        mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2));

        // Vertical isolation: Employee gets 403 on Admin/PM portal APIs
        mockMvc.perform(get("/api/projects").header("Authorization", "Bearer " + empAToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + empAToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/documents").header("Authorization", "Bearer " + empAToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/approvals").header("Authorization", "Bearer " + empAToken)).andExpect(status().isForbidden());

        // Task status state machine enforcement for Employee
        mockMvc.perform(patch("/api/employee/tasks/" + taskAId)
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "COMPLETED"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/employee/tasks/" + taskAId)
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "REVIEW"))))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(patch("/api/employee/tasks/" + taskAId)
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "IN_PROGRESS"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("IN_PROGRESS"));

        mockMvc.perform(patch("/api/employee/tasks/" + taskAId)
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "REVIEW"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("REVIEW"));

        // PM rejects with feedback -> Employee fixes & resubmits -> PM completes
        mockMvc.perform(patch("/api/tasks/" + taskAId)
                        .header("Authorization", "Bearer " + pmAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "REJECTED",
                                "note", "Add mobile viewport validation"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("REJECTED"));

        mockMvc.perform(patch("/api/employee/tasks/" + taskAId)
                        .header("Authorization", "Bearer " + empAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "REVIEW"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("REVIEW"));

        mockMvc.perform(patch("/api/tasks/" + taskAId)
                        .header("Authorization", "Bearer " + pmAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "COMPLETED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("COMPLETED"));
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

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.path("accessToken").asText();
    }
}
