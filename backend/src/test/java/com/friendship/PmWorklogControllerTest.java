package com.friendship;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
import com.friendship.modules.project.repository.ProjectWorklogRepository;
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
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskCommentRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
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
class PmWorklogControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private ProjectWorklogRepository worklogRepository;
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

    private String superAdminToken;
    private String adminToken;
    private String pmToken;
    private String devToken;
    private String empToken;
    private String clientToken;

    private User pmUser;
    private User empUser;
    private Long projectAId;
    private Long projectBId;

    @BeforeEach
    void setUp() throws Exception {
        cleanDatabase();

        createUser("Super Admin", "superadmin.wl@friendship.test", "StrongPass@123", RoleCode.SUPER_ADMIN);
        createUser("Company Admin", "admin.wl@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        pmUser = createUser("Project Manager", "pm.wl@friendship.test", "StrongPass@123", RoleCode.PROJECT_MANAGER);
        User devUser = createUser("Lead Developer", "dev.wl@friendship.test", "StrongPass@123", RoleCode.DEVELOPER);
        empUser = createUser("Delivery Employee", "emp.wl@friendship.test", "StrongPass@123", RoleCode.EMPLOYEE);
        createUser("Portal Client", "client.wl@friendship.test", "StrongPass@123", RoleCode.CLIENT);

        superAdminToken = login("superadmin.wl@friendship.test", "StrongPass@123");
        adminToken = login("admin.wl@friendship.test", "StrongPass@123");
        pmToken = login("pm.wl@friendship.test", "StrongPass@123");
        devToken = login("dev.wl@friendship.test", "StrongPass@123");
        empToken = login("emp.wl@friendship.test", "StrongPass@123");
        clientToken = login("client.wl@friendship.test", "StrongPass@123");

        Organization org = new Organization();
        org.setName("Friendship Client Org");
        org.setBillingEmail("billing@friendship-client.test");
        org.setStatus(OrganizationStatus.ACTIVE);
        org.setIndustry("FinTech");
        org = organizationRepository.save(org);

        projectAId = createProject(pmToken, org.getId(), "Fintech Platform", List.of(empUser.getId(), devUser.getId()));
        projectBId = createProject(pmToken, org.getId(), "Analytics Portal", List.of(empUser.getId()));
    }

    @AfterEach
    void tearDown() {
        cleanDatabase();
    }

    private void cleanDatabase() {
        authRateLimitFilter.clearAllBuckets();
        worklogRepository.deleteAll();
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
    void rejectsUnauthorizedAndMalformedJwtRequests() throws Exception {
        mockMvc.perform(get("/api/v1/pm/worklogs"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

        mockMvc.perform(get("/api/v1/pm/worklogs?projectId=f")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void returnsBadRequestForNonNumericAndInvalidProjectId() throws Exception {
        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("projectId", "f")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
                .andExpect(jsonPath("$.fieldErrors.projectId").exists())
                .andExpect(jsonPath("$.path").value("/api/v1/pm/worklogs"));

        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("userId", "abc")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
                .andExpect(jsonPath("$.fieldErrors.userId").exists());

        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("projectId", "0")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors").isNotEmpty());

        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("projectId", "-1")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors").isNotEmpty());

        mockMvc.perform(get("/api/v1/pm/worklogs/summary")
                        .param("projectId", "f")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
                .andExpect(jsonPath("$.fieldErrors.projectId").exists());

        mockMvc.perform(get("/api/v1/pm/worklogs/summary")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MISSING_PARAMETER"))
                .andExpect(jsonPath("$.fieldErrors.projectId").exists());
    }

    @Test
    void handlesEmptyValidAndNonExistentProjectIds() throws Exception {
        Long wlA = createWorklog(empToken, projectAId, "2026-12-18", "3.50", "Built API validation");
        Long wlB = createWorklog(pmToken, projectBId, "2026-12-19", "2.00", "Sprint review");

        // Without projectId
        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[*].id", hasItem(wlA.intValue())))
                .andExpect(jsonPath("$.items[*].id", hasItem(wlB.intValue())));

        // Empty projectId param is treated as null (unfiltered)
        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("projectId", "")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2));

        // Valid projectId filters strictly to that project
        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("projectId", String.valueOf(projectAId))
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(wlA))
                .andExpect(jsonPath("$.items[0].projectId").value(projectAId))
                .andExpect(jsonPath("$.items[0].projectName").value("Fintech Platform"));

        // Non-existent projectId returns empty page on list and 404 on summary / create
        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("projectId", "999999")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0));

        mockMvc.perform(get("/api/v1/pm/worklogs/summary")
                        .param("projectId", "999999")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));

        mockMvc.perform(post("/api/v1/pm/worklogs")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "projectId", 999999,
                                "workDate", "2026-12-19",
                                "hours", 1.5,
                                "description", "Unknown project"
                        ))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void enforcesRoleBasedAccessAndWorkflowApproval() throws Exception {
        Long empWorklogId = createWorklog(empToken, projectAId, "2026-12-18", "4.00", "Employee delivery work");
        Long pmWorklogId = createWorklog(pmToken, projectBId, "2026-12-18", "1.50", "PM planning work");

        // CLIENT role must be forbidden
        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        // EMPLOYEE only sees own worklogs even when requesting another userId
        mockMvc.perform(get("/api/v1/pm/worklogs")
                        .param("userId", String.valueOf(pmUser.getId()))
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(empWorklogId))
                .andExpect(jsonPath("$.capabilities.canApprove").value(false));

        // EMPLOYEE cannot approve or delete PM worklog
        mockMvc.perform(patch("/api/v1/pm/worklogs/" + empWorklogId + "/approve")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/v1/pm/worklogs/" + pmWorklogId)
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        // DEVELOPER, ADMIN, SUPER_ADMIN can read filtered worklogs
        for (String token : List.of(devToken, adminToken, superAdminToken)) {
            mockMvc.perform(get("/api/v1/pm/worklogs")
                            .param("projectId", String.valueOf(projectAId))
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.items.length()").value(1));
        }

        // PM cannot approve own worklog (422), but can approve Employee worklog (200)
        mockMvc.perform(patch("/api/v1/pm/worklogs/" + pmWorklogId + "/approve")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(patch("/api/v1/pm/worklogs/" + empWorklogId + "/approve")
                        .header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/v1/pm/worklogs/summary")
                        .param("projectId", String.valueOf(projectAId))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.projectId").value(projectAId))
                .andExpect(jsonPath("$.entryCount").value(1));
    }

    private Long createProject(String token, Long orgId, String name, List<Long> memberIds) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/projects")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", name,
                                "organizationId", orgId,
                                "status", "ACTIVE",
                                "memberUserIds", memberIds
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("item").path("id").asLong();
    }

    private Long createWorklog(
            String token,
            Long projectId,
            String workDate,
            String hours,
            String description
    ) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/pm/worklogs")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "projectId", projectId,
                                "workDate", workDate,
                                "hours", Double.parseDouble(hours),
                                "description", description
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("id").asLong();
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
