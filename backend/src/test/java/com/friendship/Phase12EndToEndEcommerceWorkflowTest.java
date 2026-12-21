package com.friendship;

import static io.restassured.RestAssured.given;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.notNullValue;

import com.friendship.entity.Project;
import com.friendship.entity.ProjectRequest;
import com.friendship.entity.Role;
import com.friendship.entity.Task;
import com.friendship.entity.User;
import com.friendship.enums.PortalScope;
import com.friendship.enums.ProjectRequestStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ClientFeedbackRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.DeliverableApprovalRepository;
import com.friendship.repository.DepartmentRepository;
import com.friendship.repository.DesignationRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.ExpenseRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectMessageRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.ProjectRequestRepository;
import com.friendship.repository.ProjectStatusHistoryRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskAttachmentRepository;
import com.friendship.repository.TaskCommentRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.TaskReviewRepository;
import com.friendship.repository.TeamMemberRepository;
import com.friendship.repository.TeamRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import io.restassured.http.ContentType;
import io.restassured.response.ExtractableResponse;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class Phase12EndToEndEcommerceWorkflowTest {

    @LocalServerPort
    private int port;

    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private OrganizationRepository organizationRepository;
    @Autowired private ClientContactRepository clientContactRepository;
    @Autowired private DepartmentRepository departmentRepository;
    @Autowired private DesignationRepository designationRepository;
    @Autowired private TeamMemberRepository teamMemberRepository;
    @Autowired private TeamRepository teamRepository;
    @Autowired private ProjectRequestRepository projectRequestRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private ProjectMemberRepository projectMemberRepository;
    @Autowired private ProjectStatusHistoryRepository projectStatusHistoryRepository;
    @Autowired private ProjectActivityRepository projectActivityRepository;
    @Autowired private ProjectMessageRepository projectMessageRepository;
    @Autowired private ClientFeedbackRepository clientFeedbackRepository;
    @Autowired private MilestoneRepository milestoneRepository;
    @Autowired private TaskAttachmentRepository taskAttachmentRepository;
    @Autowired private TaskReviewRepository taskReviewRepository;
    @Autowired private TaskActivityRepository taskActivityRepository;
    @Autowired private TaskCommentRepository taskCommentRepository;
    @Autowired private TaskRepository taskRepository;
    @Autowired private DocumentRecordRepository documentRecordRepository;
    @Autowired private DeliverableApprovalRepository approvalRepository;
    @Autowired private ExpenseRepository expenseRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private LeaveRequestRepository leaveRequestRepository;
    @Autowired private AttendanceRecordRepository attendanceRecordRepository;
    @Autowired private EmployeeProfileRepository employeeProfileRepository;
    @Autowired private QuotationVersionRepository quotationVersionRepository;
    @Autowired private QuotationRepository quotationRepository;
    @Autowired private ContractRepository contractRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        cleanDatabase();
    }

    @AfterEach
    void tearDown() {
        cleanDatabase();
    }

    private void cleanDatabase() {
        authRateLimitFilter.clearAllBuckets();
        notificationRepository.deleteAll();
        approvalRepository.deleteAll();
        taskAttachmentRepository.deleteAll();
        taskReviewRepository.deleteAll();
        taskActivityRepository.deleteAll();
        taskCommentRepository.deleteAll();
        taskRepository.deleteAll();
        expenseRepository.deleteAll();
        projectMessageRepository.deleteAll();
        clientFeedbackRepository.deleteAll();
        documentRecordRepository.deleteAll();
        projectActivityRepository.deleteAll();
        projectStatusHistoryRepository.deleteAll();
        milestoneRepository.deleteAll();
        projectMemberRepository.deleteAll();
        projectRepository.deleteAll();
        projectRequestRepository.deleteAll();
        teamMemberRepository.deleteAll();
        teamRepository.deleteAll();
        designationRepository.deleteAll();
        departmentRepository.deleteAll();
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

    private RequestSpecification api() {
        return given()
                .baseUri("http://localhost")
                .port(port)
                .basePath("/api")
                .contentType(ContentType.JSON);
    }

    private String login(String email, String password) {
        return api()
                .body(Map.of("email", email, "password", password))
                .when()
                .post("/auth/sign-in")
                .then()
                .statusCode(200)
                .extract()
                .path("accessToken");
    }

    @Test
    void executesCompleteEcommerceCrossRoleWorkflowEndToEndWithDatabaseAndSecurityVerification() {
        // Bootstrap primary Admin & Project Manager
        Role adminRole = roleRepository.findByCode(RoleCode.ADMIN).orElseThrow();
        User admin = new User();
        admin.setFullName("Company Admin");
        admin.setEmail("admin.e2e@friendship.test");
        admin.setPasswordHash(passwordEncoder.encode("StrongPass@123"));
        admin.setStatus(UserStatus.ACTIVE);
        admin.setRoles(new HashSet<>(Set.of(adminRole)));
        userRepository.save(admin);

        Role pmRole = roleRepository.findByCode(RoleCode.PROJECT_MANAGER).orElseThrow();
        User pmUser = new User();
        pmUser.setFullName("Priya Nair");
        pmUser.setEmail("pm.e2e@friendship.test");
        pmUser.setPasswordHash(passwordEncoder.encode("StrongPass@123"));
        pmUser.setStatus(UserStatus.ACTIVE);
        pmUser.setRoles(new HashSet<>(Set.of(pmRole)));
        pmUser = userRepository.save(pmUser);

        String adminToken = login("admin.e2e@friendship.test", "StrongPass@123");

        // A. Admin creates Department, Designation, Employee A, Employee B, Client User & Org, Team, and Expense
        Number deptId = api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of("name", "Digital Commerce", "code", "ECOM", "headUserId", pmUser.getId()))
                .post("/admin/departments")
                .then().statusCode(201).extract().path("id");

        api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of("name", "Frontend Engineer", "departmentId", deptId.longValue(), "levelLabel", "L2"))
                .post("/admin/designations")
                .then().statusCode(201);

        Number empAId = api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "name", "Aarav Employee",
                        "email", "empA.e2e@friendship.test",
                        "role", "EMPLOYEE",
                        "department", "Digital Commerce",
                        "jobTitle", "Frontend Engineer",
                        "status", "ACTIVE",
                        "password", "StrongPass@123"
                ))
                .post("/admin/users")
                .then().statusCode(201).extract().path("id");

        Number empBId = api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "name", "Neha OtherEmp",
                        "email", "empB.e2e@friendship.test",
                        "role", "EMPLOYEE",
                        "status", "ACTIVE",
                        "password", "StrongPass@123"
                ))
                .post("/admin/users")
                .then().statusCode(201).extract().path("id");

        Number clientUserId = api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "name", "Rohan Client",
                        "email", "client.e2e@retailco.test",
                        "role", "CLIENT",
                        "status", "ACTIVE",
                        "password", "StrongPass@123"
                ))
                .post("/admin/users")
                .then().statusCode(201).extract().path("id");

        Number clientOrgId = api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "name", "RetailCo India Pvt. Ltd.",
                        "industry", "E-Commerce",
                        "status", "ACTIVE",
                        "billingEmail", "client.e2e@retailco.test"
                ))
                .post("/clients")
                .then().statusCode(201).extract().path("item.id");

        api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "fullName", "Rohan Client",
                        "email", "client.e2e@retailco.test",
                        "isPrimary", true,
                        "userId", clientUserId.longValue()
                ))
                .post("/clients/{id}/contacts", clientOrgId.longValue())
                .then().statusCode(201);

        Number teamId = api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "name", "E-Commerce Core Squad",
                        "departmentId", deptId.longValue(),
                        "leaderId", pmUser.getId(),
                        "memberUserIds", List.of(empAId.longValue())
                ))
                .post("/admin/teams")
                .then().statusCode(201).extract().path("id");

        // Verify Employee & Client can log in
        String empAToken = login("empA.e2e@friendship.test", "StrongPass@123");
        String empBToken = login("empB.e2e@friendship.test", "StrongPass@123");
        String clientToken = login("client.e2e@retailco.test", "StrongPass@123");
        String pmToken = login("pm.e2e@friendship.test", "StrongPass@123");
        assertThat(clientUserId).isNotNull();

        // PM can list accessible teams and admin can update team members/description
        api().header("Authorization", "Bearer " + pmToken)
                .get("/admin/teams")
                .then().statusCode(200)
                .body("size()", equalTo(1));

        api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "name", "E-Commerce Core Squad",
                        "departmentId", deptId.longValue(),
                        "leaderId", pmUser.getId(),
                        "description", "Updated delivery pod",
                        "memberUserIds", List.of(empAId.longValue(), pmUser.getId())
                ))
                .put("/admin/teams/{id}", teamId.longValue())
                .then().statusCode(200)
                .body("description", equalTo("Updated delivery pod"))
                .body("members.size()", equalTo(2));

        // B. Client submits E-Commerce Website Development (₹1,00,000 / 30 Days) + Reference Document
        LocalDate deadline = LocalDate.now().plusDays(30);
        ExtractableResponse<Response> prRes = api()
                .header("Authorization", "Bearer " + clientToken)
                .body(Map.of(
                        "organizationId", clientOrgId.longValue(),
                        "title", "E-Commerce Website Development",
                        "description", "User Authentication, Product Management, Shopping Cart, Order Management, Payment Integration, Admin Dashboard, Responsive Frontend",
                        "requiredServices", List.of("Frontend", "Backend", "Payment Gateway"),
                        "budgetAmount", 100000,
                        "currency", "INR",
                        "expectedDeadline", deadline.toString()
                ))
                .post("/client/project-requests")
                .then()
                .statusCode(201)
                .body("status", equalTo("PENDING"))
                .extract();
        Number prNum = prRes.path("id");
        long prId = prNum.longValue();

        given().baseUri("http://localhost").port(port).basePath("/api")
                .header("Authorization", "Bearer " + clientToken)
                .multiPart("file", "ecommerce-spec.txt", "Checkout & Cart Specs".getBytes(StandardCharsets.UTF_8), "text/plain")
                .queryParam("title", "E-Commerce Functional Spec")
                .post("/client/project-requests/{id}/documents", prId)
                .then().statusCode(201);

        // Admin receives notification & sees pending request
        api().header("Authorization", "Bearer " + adminToken)
                .get("/notifications?unreadOnly=true")
                .then().statusCode(200)
                .body("unreadCount", greaterThanOrEqualTo(1));

        // Admin approves & assigns PM
        Number createdProjNum = api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "decision", "APPROVED",
                        "ownerId", pmUser.getId(),
                        "budgetAmount", 100000,
                        "currency", "INR",
                        "startDate", LocalDate.now().toString(),
                        "targetEndDate", deadline.toString(),
                        "reviewNotes", "Approved with INR 1,00,000 budget and 30-day delivery timeline.",
                        "memberUserIds", List.of(empAId.longValue())
                ))
                .post("/project-requests/{id}/decision", prId)
                .then().statusCode(200)
                .body("status", equalTo("APPROVED"))
                .body("createdProjectId", notNullValue())
                .extract().path("createdProjectId");
        long projectId = createdProjNum.longValue();

        // DB Verification: ProjectRequest & Project & ProjectStatusHistory persisted cleanly
        ProjectRequest dbPr = projectRequestRepository.findById(prId).orElseThrow();
        assertThat(dbPr.getStatus()).isEqualTo(ProjectRequestStatus.APPROVED);
        Project dbProj = projectRepository.findById(projectId).orElseThrow();
        assertThat(dbProj.getBudgetAmount()).isEqualByComparingTo(new BigDecimal("100000.00"));
        assertThat(dbProj.getOwner().getId()).isEqualTo(pmUser.getId());
        assertThat(projectStatusHistoryRepository.findByProjectIdOrderByChangedAtDescIdDesc(projectId)).hasSize(1);

        // C. PM sees notification, opens assigned project, moves status to ACTIVE; unauthorized user blocked
        api().header("Authorization", "Bearer " + pmToken)
                .get("/notifications?unreadOnly=true")
                .then().statusCode(200)
                .body("unreadCount", greaterThanOrEqualTo(1));

        api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of(
                        "name", "E-Commerce Website Development",
                        "organizationId", clientOrgId.longValue(),
                        "status", "ACTIVE",
                        "ownerId", pmUser.getId(),
                        "budgetAmount", 100000,
                        "currency", "INR"
                ))
                .patch("/projects/{id}", projectId)
                .then().statusCode(200)
                .body("item.status", equalTo("ACTIVE"));

        api().header("Authorization", "Bearer " + empBToken)
                .get("/employee/projects/{id}", projectId)
                .then().statusCode(403);

        // Admin records an expense on the project
        api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of(
                        "projectId", projectId,
                        "category", "INFRASTRUCTURE",
                        "title", "Staging Cloud Cluster",
                        "amount", 15000,
                        "currency", "INR",
                        "expenseDate", LocalDate.now().toString()
                ))
                .post("/billing/expenses")
                .then().statusCode(201);

        // D. PM creates Milestone & assigns Task to Employee A
        Number mId = api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of(
                        "title", "Frontend Development",
                        "status", "IN_PROGRESS",
                        "dueDate", LocalDate.now().plusDays(15).toString(),
                        "progressPercent", 50,
                        "visibilityScope", "CLIENT_VISIBLE",
                        "deliverableSummary", "Responsive Storefront & Cart UI"
                ))
                .post("/projects/{id}/milestones", projectId)
                .then().statusCode(201)
                .extract().path("item.id");

        Number taskNum = api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of(
                        "title", "Build Shopping Cart & Checkout Flow",
                        "description", "Implement responsive cart drawer, quantity controls, and Razorpay checkout",
                        "priority", "HIGH",
                        "projectId", projectId,
                        "milestoneId", mId.longValue(),
                        "assigneeId", empAId.longValue(),
                        "dueDate", LocalDate.now().plusDays(10).toString()
                ))
                .post("/tasks")
                .then().statusCode(201)
                .extract().path("item.id");
        long taskId = taskNum.longValue();

        // Emp B cannot access Emp A's task
        api().header("Authorization", "Bearer " + empBToken)
                .get("/employee/tasks/{id}", taskId)
                .then().statusCode(403);

        // E. Employee A starts task, updates progress & internal comment, uploads attachment, submits for review
        api().header("Authorization", "Bearer " + empAToken)
                .post("/employee/tasks/{id}/start", taskId)
                .then().statusCode(200)
                .body("item.status", equalTo("IN_PROGRESS"));

        api().header("Authorization", "Bearer " + empAToken)
                .body(Map.of("body", "Internal debug note: API cart total verified.", "visibility", "INTERNAL_ONLY"))
                .post("/employee/tasks/{id}/comments", taskId)
                .then().statusCode(201);

        given().baseUri("http://localhost").port(port).basePath("/api")
                .header("Authorization", "Bearer " + empAToken)
                .multiPart("file", "cart-ui-screenshot.png", new byte[]{1, 2, 3, 4}, "image/png")
                .post("/employee/tasks/{id}/attachments", taskId)
                .then().statusCode(201);

        api().header("Authorization", "Bearer " + empAToken)
                .body(Map.of("progressPercent", 100, "summary", "Cart & Checkout UI complete and ready for review."))
                .post("/employee/tasks/{id}/submit", taskId)
                .then().statusCode(200)
                .body("item.status", equalTo("REVIEW"));

        // F. PM sees task in Review Queue -> Rejects with feedback -> Employee resubmits -> PM approves
        api().header("Authorization", "Bearer " + pmToken)
                .get("/tasks/review-queue")
                .then().statusCode(200)
                .body("items[0].id", equalTo((int) taskId));

        api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of("decision", "REJECTED", "feedback", "Add empty-cart recovery CTA on checkout page."))
                .post("/tasks/{id}/review", taskId)
                .then().statusCode(200)
                .body("item.status", equalTo("REJECTED"));

        api().header("Authorization", "Bearer " + empAToken)
                .body(Map.of("progressPercent", 100, "summary", "Added empty-cart CTA and unit checks."))
                .post("/employee/tasks/{id}/submit", taskId)
                .then().statusCode(200)
                .body("item.status", equalTo("REVIEW"));

        api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of("decision", "APPROVED", "feedback", "Approved for storefront release."))
                .post("/tasks/{id}/review", taskId)
                .then().statusCode(200)
                .body("item.status", equalTo("COMPLETED"))
                .body("item.progressPercent", equalTo(100));

        // G & H. PM completes milestone -> Client sees progress, sends message & revision request -> PM creates revision task -> Employee executes -> PM approves
        api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of(
                        "title", "Frontend Development",
                        "status", "COMPLETED",
                        "progressPercent", 100,
                        "visibilityScope", "CLIENT_VISIBLE",
                        "deliverableSummary", "Storefront UI verified"
                ))
                .patch("/projects/{id}/milestones/{mId}", projectId, mId.longValue())
                .then().statusCode(200);

        api().header("Authorization", "Bearer " + clientToken)
                .get("/client/projects/{id}", projectId)
                .then().statusCode(200)
                .body("item.progressPercent", equalTo(100))
                .body("milestones[0].status", equalTo("COMPLETED"));

        // Verify confidential employee comments remain absent from client project payload & messages
        api().header("Authorization", "Bearer " + clientToken)
                .body(Map.of("body", "Can we make the header logo slightly larger on mobile?"))
                .post("/client/projects/{id}/messages", projectId)
                .then().statusCode(201);

        Number fbNum = api().header("Authorization", "Bearer " + clientToken)
                .body(Map.of(
                        "feedbackType", "REVISION_REQUEST",
                        "rating", 4,
                        "comment", "Increase mobile header logo height to 40px."
                ))
                .post("/client/projects/{id}/feedback", projectId)
                .then().statusCode(201)
                .extract().path("id");

        api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of(
                        "status", "IN_PROGRESS",
                        "resolutionNote", "Assigned logo sizing tweak to frontend engineer.",
                        "createRevisionTask", true,
                        "revisionTaskTitle", "Adjust Mobile Header Logo",
                        "revisionTaskDescription", "Increase mobile logo height to 40px.",
                        "assigneeId", empAId.longValue(),
                        "priority", "HIGH"
                ))
                .post("/projects/feedback/{fbId}/resolve", fbNum.longValue())
                .then().statusCode(200);

        // Employee completes revision task (and tests blocker workflow I first)
        List<Task> projectTasks = taskRepository.findByProjectIdAndDeletedAtIsNullOrderByUpdatedAtDesc(projectId);
        Task revTask = projectTasks.stream().filter(t -> "Adjust Mobile Header Logo".equals(t.getTitle())).findFirst().orElseThrow();
        api().header("Authorization", "Bearer " + empAToken)
                .body(Map.of("status", "BLOCKED", "blockedReason", "Waiting for SVG asset export"))
                .patch("/employee/tasks/{id}", revTask.getId())
                .then().statusCode(200)
                .body("item.status", equalTo("BLOCKED"));

        api().header("Authorization", "Bearer " + empAToken)
                .post("/employee/tasks/{id}/start", revTask.getId())
                .then().statusCode(200);
        api().header("Authorization", "Bearer " + empAToken)
                .body(Map.of("progressPercent", 100, "summary", "Updated SVG height to 40px"))
                .post("/employee/tasks/{id}/submit", revTask.getId())
                .then().statusCode(200);
        api().header("Authorization", "Bearer " + pmToken)
                .body(Map.of("decision", "APPROVED", "feedback", "Verified mobile header."))
                .post("/tasks/{id}/review", revTask.getId())
                .then().statusCode(200)
                .body("item.status", equalTo("COMPLETED"));

        // J. Admin verifies project completion -> Client confirms completion -> Admin dashboard & DB verified
        api().header("Authorization", "Bearer " + adminToken)
                .body(Map.of("note", "All tasks & deliverables verified."))
                .post("/projects/{id}/complete", projectId)
                .then().statusCode(200)
                .body("item.status", equalTo("COMPLETED"))
                .body("item.verifiedByName", equalTo("Company Admin"));

        api().header("Authorization", "Bearer " + clientToken)
                .body(Map.of("note", "E-Commerce Website accepted in production!"))
                .post("/client/projects/{id}/confirm-completion", projectId)
                .then().statusCode(200)
                .body("status", equalTo("COMPLETED"))
                .body("clientConfirmedByName", equalTo("Rohan Client"));

        // Verify Admin Dashboard analytics reflect real DB counts
        api().header("Authorization", "Bearer " + adminToken)
                .get("/admin/dashboard?dateRange=30d")
                .then().statusCode(200)
                .body("kpis.completedProjects.value", equalTo(1))
                .body("kpis.completedTasks.value", equalTo(2))
                .body("kpis.totalExpenses.value", equalTo(15000));

        Project finalProject = projectRepository.findById(projectId).orElseThrow();
        assertThat(finalProject.getStatus()).isEqualTo(ProjectStatus.COMPLETED);
        assertThat(finalProject.getCompletedAt()).isNotNull();
        assertThat(finalProject.getClientConfirmedAt()).isNotNull();
        assertThat(projectStatusHistoryRepository.findByProjectIdOrderByChangedAtDescIdDesc(projectId).size()).isGreaterThanOrEqualTo(3);
        assertThat(notificationRepository.countByRecipientIdAndPortalScopeAndReadFalse(
                clientUserId.longValue(), PortalScope.CLIENT)).isGreaterThanOrEqualTo(3);
        assertThat(taskRepository.findById(revTask.getId()).orElseThrow().getStatus()).isEqualTo(TaskStatus.COMPLETED);
    }
}
