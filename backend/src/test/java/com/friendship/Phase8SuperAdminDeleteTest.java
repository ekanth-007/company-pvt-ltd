package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.Contact;
import com.friendship.entity.Contract;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Enquiry;
import com.friendship.entity.Invoice;
import com.friendship.entity.Lead;
import com.friendship.entity.Opportunity;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Quotation;
import com.friendship.entity.Role;
import com.friendship.entity.SupportTicket;
import com.friendship.entity.Task;
import com.friendship.entity.TicketMessage;
import com.friendship.entity.User;
import com.friendship.enums.ContractStatus;
import com.friendship.enums.EnquiryStatus;
import com.friendship.enums.LeadStatus;
import com.friendship.enums.OpportunityStage;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.QuotationStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.SupportMessageType;
import com.friendship.enums.SupportStatus;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.UserStatus;
import com.friendship.enums.VisibilityScope;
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
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashSet;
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
class Phase8SuperAdminDeleteTest {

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
    private OpportunityStageHistoryRepository opportunityStageHistoryRepository;
    @Autowired
    private OpportunityRepository opportunityRepository;
    @Autowired
    private ContactRepository contactRepository;
    @Autowired
    private LeadRepository leadRepository;
    @Autowired
    private CrmActivityRepository crmActivityRepository;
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
        opportunityStageHistoryRepository.deleteAll();
        opportunityRepository.deleteAll();
        contactRepository.deleteAll();
        leadRepository.deleteAll();
        crmActivityRepository.deleteAll();
        organizationRepository.deleteAll();
        enquiryRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldForbidDeleteEndpointsForNonSuperAdminRoles() throws Exception {
        createUser("Admin User", "admin.del@friendship.test", "StrongPass@123", RoleCode.ADMIN);
        createUser("PM User", "pm.del@friendship.test", "StrongPass@123", RoleCode.PROJECT_MANAGER);
        User victimUser = createUser("Client User", "client.del@friendship.test", "StrongPass@123", RoleCode.CLIENT);

        Organization org = createOrganization("Rbac Corp");
        Enquiry enquiry = createEnquiry("Rbac Enquiry");
        Lead lead = createLead("Rbac Lead");
        Contact contact = createContact(org, "Rbac Contact");
        Opportunity opp = createOpportunity(org, "Rbac Opp");
        Contract contract = createContract(org, "CTR-RBAC-1");
        Quotation quotation = createQuotation(org, "QTN-RBAC-1");
        Project project = createProject(org, "PRJ-RBAC-1", "Rbac Project");
        DocumentRecord doc = createDocument(org, project, "Rbac Doc");
        Task task = createTask(project, "Rbac Task");
        SupportTicket ticket = createTicket(org, victimUser, "SUP-RBAC-1");
        Invoice invoice = createInvoice(org, "INV-RBAC-1", BigDecimal.ZERO, PaymentStatus.UNPAID);

        String adminToken = signIn("admin.del@friendship.test", "StrongPass@123");
        String pmToken = signIn("pm.del@friendship.test", "StrongPass@123");
        String clientToken = signIn("client.del@friendship.test", "StrongPass@123");

        String[] paths = {
                "/api/admin/users/" + victimUser.getId(),
                "/api/crm/enquiries/" + enquiry.getId(),
                "/api/crm/leads/" + lead.getId(),
                "/api/crm/contacts/" + contact.getId(),
                "/api/crm/organizations/" + org.getId(),
                "/api/crm/opportunities/" + opp.getId(),
                "/api/clients/" + org.getId(),
                "/api/contracts/" + contract.getId(),
                "/api/sales/quotations/" + quotation.getId(),
                "/api/projects/" + project.getId(),
                "/api/documents/" + doc.getId(),
                "/api/tasks/" + task.getId(),
                "/api/support/" + ticket.getId(),
                "/api/billing/invoices/" + invoice.getId()
        };

        for (String token : new String[]{adminToken, pmToken, clientToken}) {
            for (String path : paths) {
                mockMvc.perform(delete(path).header("Authorization", "Bearer " + token))
                        .andExpect(status().isForbidden());
            }
        }
    }

    @Test
    void shouldAllowSuperAdminDeleteAcrossModulesAndEnforceGuardrails() throws Exception {
        User superAdmin = createUser("Super Admin", "super.del@friendship.test", "StrongPass@123", RoleCode.SUPER_ADMIN);
        User regularUser = createUser("Regular User", "dev.del@friendship.test", "StrongPass@123", RoleCode.DEVELOPER);

        Organization crmOrg = createOrganization("CRM Delete Org");
        Organization clientOrg = createOrganization("Client Delete Org");
        Organization paidClientOrg = createOrganization("Paid Client Org");
        Organization cascadeOrg = createOrganization("Cascade Client Org");
        Enquiry enquiry = createEnquiry("Enquiry To Delete");
        Lead lead = createLead("Lead To Delete");
        Contact contact = createContact(crmOrg, "Contact To Delete");
        Opportunity opp = createOpportunity(crmOrg, "Opp To Delete");
        Contract contract = createContract(clientOrg, "CTR-DEL-1");
        Quotation quotation = createQuotation(clientOrg, "QTN-DEL-1");
        Project project = createProject(clientOrg, "PRJ-DEL-1", "Project To Delete");
        DocumentRecord doc = createDocument(clientOrg, project, "Doc To Delete");
        Task task = createTask(project, "Task To Delete");
        SupportTicket ticket = createTicket(clientOrg, regularUser, "SUP-DEL-1");
        Invoice unpaidInvoice = createInvoice(clientOrg, "INV-UNPAID-1", BigDecimal.ZERO, PaymentStatus.UNPAID);
        Invoice paidInvoice = createInvoice(paidClientOrg, "INV-PAID-1", new BigDecimal("500.00"), PaymentStatus.PARTIALLY_PAID);

        // Cascade org still has linked project, quotation, ticket, and unpaid invoice when deleted
        createProject(cascadeOrg, "PRJ-CAS-1", "Cascade Project");
        createQuotation(cascadeOrg, "QTN-CAS-1");
        createTicket(cascadeOrg, regularUser, "SUP-CAS-1");
        createInvoice(cascadeOrg, "INV-CAS-1", BigDecimal.ZERO, PaymentStatus.UNPAID);

        Payment payment = new Payment();
        payment.setReceiptNumber("RCPT-DEL-1");
        payment.setReferenceNumber("REF-DEL-1");
        payment.setInvoice(paidInvoice);
        payment.setOrganization(paidClientOrg);
        payment.setPaidAt(Instant.now());
        payment.setAmount(new BigDecimal("500.00"));
        payment.setCurrency("INR");
        payment.setMethodLabel("UPI");
        payment.setStatus("SETTLED");
        paymentRepository.save(payment);

        String superToken = signIn("super.del@friendship.test", "StrongPass@123");

        // Guardrail 1: Cannot delete own SUPER_ADMIN account
        mockMvc.perform(delete("/api/admin/users/" + superAdmin.getId())
                        .header("Authorization", "Bearer " + superToken))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("CANNOT_DELETE_SELF"));

        // Guardrail 2: Cannot delete invoice with recorded payments
        mockMvc.perform(delete("/api/billing/invoices/" + paidInvoice.getId())
                        .header("Authorization", "Bearer " + superToken))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("CANNOT_DELETE_PAID_INVOICE"));

        // Guardrail 3: Cannot delete organization with recorded payments
        mockMvc.perform(delete("/api/clients/" + paidClientOrg.getId())
                        .header("Authorization", "Bearer " + superToken))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("CANNOT_DELETE_CLIENT_WITH_PAYMENTS"));

        // Succeed on all deletable resources
        mockMvc.perform(delete("/api/crm/enquiries/" + enquiry.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/crm/leads/" + lead.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/crm/contacts/" + contact.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/crm/opportunities/" + opp.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/contracts/" + contract.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/sales/quotations/" + quotation.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/documents/" + doc.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/tasks/" + task.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/projects/" + project.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/support/" + ticket.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/billing/invoices/" + unpaidInvoice.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/crm/organizations/" + crmOrg.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/clients/" + clientOrg.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/clients/" + cascadeOrg.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/admin/users/" + regularUser.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());

        // Verify records no longer appear in active queries or get endpoints
        mockMvc.perform(get("/api/crm/enquiries/" + enquiry.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/projects/" + project.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/tasks/" + task.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/support/" + ticket.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/billing/invoices/" + unpaidInvoice.getId()).header("Authorization", "Bearer " + superToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/admin/users?search=dev.del@friendship.test").header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(0));

        // Verify every deleted record is physically removed from the database
        assertThat(enquiryRepository.findById(enquiry.getId())).isEmpty();
        assertThat(leadRepository.findById(lead.getId())).isEmpty();
        assertThat(contactRepository.findById(contact.getId())).isEmpty();
        assertThat(opportunityRepository.findById(opp.getId())).isEmpty();
        assertThat(contractRepository.findById(contract.getId())).isEmpty();
        assertThat(quotationRepository.findById(quotation.getId())).isEmpty();
        assertThat(documentRepository.findById(doc.getId())).isEmpty();
        assertThat(taskRepository.findById(task.getId())).isEmpty();
        assertThat(projectRepository.findById(project.getId())).isEmpty();
        assertThat(supportTicketRepository.findById(ticket.getId())).isEmpty();
        assertThat(invoiceRepository.findById(unpaidInvoice.getId())).isEmpty();
        assertThat(organizationRepository.findById(crmOrg.getId())).isEmpty();
        assertThat(organizationRepository.findById(clientOrg.getId())).isEmpty();
        assertThat(organizationRepository.findById(cascadeOrg.getId())).isEmpty();
        assertThat(userRepository.findById(regularUser.getId())).isEmpty();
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

    private Organization createOrganization(String name) {
        Organization org = new Organization();
        org.setName(name);
        org.setIndustry("Software");
        org.setStatus(OrganizationStatus.ACTIVE);
        return organizationRepository.save(org);
    }

    private Enquiry createEnquiry(String subject) {
        Enquiry e = new Enquiry();
        e.setReferenceCode("ENQ-DEL-" + System.nanoTime());
        e.setName("Tester");
        e.setEmail("enq@example.test");
        e.setServiceInterest("Web Platform");
        e.setMessage(subject);
        e.setStatus(EnquiryStatus.NEW);
        return enquiryRepository.save(e);
    }

    private Lead createLead(String name) {
        Lead l = new Lead();
        l.setName(name);
        l.setEmail("lead@example.test");
        l.setServiceInterest("Cloud Architecture");
        l.setStatus(LeadStatus.NEW);
        l.setPriority(PriorityLevel.MEDIUM);
        return leadRepository.save(l);
    }

    private Contact createContact(Organization org, String fullName) {
        Contact c = new Contact();
        c.setOrganization(org);
        c.setFullName(fullName);
        c.setEmail("contact@example.test");
        return contactRepository.save(c);
    }

    private Opportunity createOpportunity(Organization org, String title) {
        Opportunity o = new Opportunity();
        o.setOrganization(org);
        o.setTitle(title);
        o.setStage(OpportunityStage.QUALIFIED);
        o.setCurrency("INR");
        o.setAmount(new BigDecimal("100000.00"));
        return opportunityRepository.save(o);
    }

    private Contract createContract(Organization org, String number) {
        Contract c = new Contract();
        c.setOrganization(org);
        c.setContractNumber(number);
        c.setTitle("MSA " + number);
        c.setContractType("MSA");
        c.setStatus(ContractStatus.DRAFT);
        c.setCurrency("INR");
        c.setContractValue(new BigDecimal("50000.00"));
        c.setBilledAmount(BigDecimal.ZERO);
        c.setRemainingAmount(new BigDecimal("50000.00"));
        c.setPaymentStatus(PaymentStatus.UNPAID);
        return contractRepository.save(c);
    }

    private Quotation createQuotation(Organization org, String number) {
        Quotation q = new Quotation();
        q.setQuotationNumber(number);
        q.setTitle("Quote " + number);
        q.setOrganization(org);
        q.setStatus(QuotationStatus.DRAFT);
        q.setCurrency("INR");
        q.setIssueDate(LocalDate.now());
        return quotationRepository.save(q);
    }

    private Project createProject(Organization org, String code, String name) {
        Project p = new Project();
        p.setCode(code);
        p.setName(name);
        p.setOrganization(org);
        p.setStatus(ProjectStatus.ACTIVE);
        return projectRepository.save(p);
    }

    private DocumentRecord createDocument(Organization org, Project project, String title) {
        DocumentRecord d = new DocumentRecord();
        d.setOrganization(org);
        d.setProject(project);
        d.setTitle(title);
        d.setFileName("doc.pdf");
        d.setCategory("DELIVERABLE");
        d.setVisibilityScope(VisibilityScope.INTERNAL_ONLY);
        return documentRepository.save(d);
    }

    private Task createTask(Project project, String title) {
        Task t = new Task();
        t.setProject(project);
        t.setTitle(title);
        t.setStatus(TaskStatus.TODO);
        t.setPriority(PriorityLevel.MEDIUM);
        return taskRepository.save(t);
    }

    private SupportTicket createTicket(Organization org, User author, String ticketNumber) {
        SupportTicket ticket = new SupportTicket();
        ticket.setTicketNumber(ticketNumber);
        ticket.setSubject("Ticket " + ticketNumber);
        ticket.setDescription("Cascade delete verification ticket");
        ticket.setCategory("Support");
        ticket.setPriority(PriorityLevel.MEDIUM);
        ticket.setStatus(SupportStatus.OPEN);
        ticket.setOrganization(org);
        ticket.setRequester(author);
        SupportTicket saved = supportTicketRepository.save(ticket);

        TicketMessage msg = new TicketMessage();
        msg.setTicket(saved);
        msg.setAuthor(author);
        msg.setAuthorName(author.getFullName());
        msg.setAuthorRole("CLIENT");
        msg.setMessageType(SupportMessageType.CLIENT_REPLY);
        msg.setVisibility(VisibilityScope.CLIENT_VISIBLE);
        msg.setBody("Cascade check message");
        ticketMessageRepository.save(msg);
        return saved;
    }

    private Invoice createInvoice(Organization org, String number, BigDecimal paid, PaymentStatus status) {
        Invoice inv = new Invoice();
        inv.setInvoiceNumber(number);
        inv.setTitle("Invoice " + number);
        inv.setOrganization(org);
        inv.setIssueDate(LocalDate.now());
        inv.setDueDate(LocalDate.now().plusDays(15));
        inv.setCurrency("INR");
        inv.setSubtotal(new BigDecimal("1000.00"));
        inv.setDiscountTotal(BigDecimal.ZERO);
        inv.setTaxTotal(BigDecimal.ZERO);
        inv.setGrandTotal(new BigDecimal("1000.00"));
        inv.setPaidAmount(paid);
        inv.setBalanceDue(new BigDecimal("1000.00").subtract(paid));
        inv.setPaymentStatus(status);
        return invoiceRepository.save(inv);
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
