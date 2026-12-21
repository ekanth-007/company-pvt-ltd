package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.config.AttendanceClockConfig.SwitchableClock;
import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.AvailabilityStatus;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.modules.finance.entity.FinancialAccount;
import com.friendship.modules.finance.entity.FinancialTransaction;
import com.friendship.modules.finance.enums.EntryType;
import com.friendship.modules.finance.repository.EmployeeCompensationRepository;
import com.friendship.modules.finance.repository.ExpenseRecordRepository;
import com.friendship.modules.finance.repository.FinancialAccountRepository;
import com.friendship.modules.finance.repository.FinancialAttachmentRepository;
import com.friendship.modules.finance.repository.FinancialAuditLogRepository;
import com.friendship.modules.finance.repository.FinancialBudgetRepository;
import com.friendship.modules.finance.repository.FinancialEntryRepository;
import com.friendship.modules.finance.repository.FinancialReconciliationRepository;
import com.friendship.modules.finance.repository.FinancialTransactionRepository;
import com.friendship.modules.finance.repository.IncomeRecordRepository;
import com.friendship.modules.finance.repository.PayrollRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.ExpenseRepository;
import com.friendship.repository.InvoiceItemRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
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
class Phase15FinanceAccountingTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private OrganizationRepository organizationRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private EmployeeProfileRepository employeeProfileRepository;
    @Autowired private InvoiceRepository invoiceRepository;
    @Autowired private InvoiceItemRepository invoiceItemRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private ExpenseRepository legacyExpenseRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthRateLimitFilter authRateLimitFilter;
    @Autowired private SwitchableClock attendanceClock;

    @Autowired private FinancialAuditLogRepository financeAuditLogRepository;
    @Autowired private FinancialAttachmentRepository financeAttachmentRepository;
    @Autowired private FinancialReconciliationRepository reconciliationRepository;
    @Autowired private FinancialBudgetRepository budgetRepository;
    @Autowired private PayrollRecordRepository payrollRepository;
    @Autowired private EmployeeCompensationRepository compensationRepository;
    @Autowired private ExpenseRecordRepository financeExpenseRepository;
    @Autowired private IncomeRecordRepository financeIncomeRepository;
    @Autowired private FinancialEntryRepository financialEntryRepository;
    @Autowired private FinancialTransactionRepository financialTransactionRepository;
    @Autowired private FinancialAccountRepository financialAccountRepository;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        financeAuditLogRepository.deleteAll();
        financeAttachmentRepository.deleteAll();
        reconciliationRepository.deleteAll();
        budgetRepository.deleteAll();
        payrollRepository.deleteAll();
        compensationRepository.deleteAll();
        financeExpenseRepository.deleteAll();
        financeIncomeRepository.deleteAll();
        financialEntryRepository.deleteAll();
        financialTransactionRepository.deleteAll();

        List<FinancialAccount> accounts = financialAccountRepository.findAll();
        accounts.forEach(acc -> acc.setCurrentBalance(acc.getOpeningBalance()));
        financialAccountRepository.saveAll(accounts);

        paymentRepository.deleteAll();
        invoiceItemRepository.deleteAll();
        invoiceRepository.deleteAll();
        legacyExpenseRepository.deleteAll();
        projectRepository.deleteAll();
        employeeProfileRepository.deleteAll();
        organizationRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    private User createUser(String fullName, String email, RoleCode roleCode) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("FinanceTest#123"));
        u.setStatus(UserStatus.ACTIVE);
        u.setRoles(new HashSet<>(Set.of(role)));
        return userRepository.save(u);
    }

    private String signIn(String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "FinanceTest#123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void enforcesStrictFinanceRbacAcrossAllNonAdminRoles() throws Exception {
        createUser("Admin User", "fin.admin@friendship.local", RoleCode.ADMIN);
        createUser("Super Admin", "fin.super@friendship.local", RoleCode.SUPER_ADMIN);
        createUser("PM User", "fin.pm@friendship.local", RoleCode.PROJECT_MANAGER);
        createUser("Employee User", "fin.emp@friendship.local", RoleCode.EMPLOYEE);
        createUser("Client User", "fin.client@friendship.local", RoleCode.CLIENT);
        createUser("Sales User", "fin.sales@friendship.local", RoleCode.SALES_MANAGER);

        mockMvc.perform(get("/api/admin/finance/overview")).andExpect(status().isUnauthorized());

        for (String email : List.of(
                "fin.pm@friendship.local",
                "fin.emp@friendship.local",
                "fin.client@friendship.local",
                "fin.sales@friendship.local"
        )) {
            String token = signIn(email);
            mockMvc.perform(get("/api/admin/finance/overview")
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get("/api/admin/finance/payroll")
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get("/api/admin/finance/ledger")
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
        }

        String adminToken = signIn("fin.admin@friendship.local");
        String superToken = signIn("fin.super@friendship.local");

        mockMvc.perform(get("/api/admin/finance/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kpis.actualAvailableBalance").value(0.0));

        mockMvc.perform(get("/api/v1/admin/finance/ledger")
                        .header("Authorization", "Bearer " + superToken))
                .andExpect(status().isOk());
    }

    @Test
    void separatesCashBalanceFromNetProfitAndMaintainsDoubleEntryBalanceAcrossLifecycle() throws Exception {
        createUser("Finance Admin", "ledger.admin@friendship.local", RoleCode.ADMIN);
        User devUser = createUser("Senior Engineer", "ledger.emp@friendship.local", RoleCode.EMPLOYEE);
        EmployeeProfile empProfile = new EmployeeProfile();
        empProfile.setUser(devUser);
        empProfile.setEmployeeCode("EMP-FIN-01");
        empProfile.setDesignation("Senior Full Stack Engineer");
        empProfile.setDepartment("Engineering");
        empProfile.setAvailabilityStatus(AvailabilityStatus.AVAILABLE);
        employeeProfileRepository.save(empProfile);

        Organization clientOrg = new Organization();
        clientOrg.setName("Nova Retail Ltd");
        clientOrg.setIndustry("E-Commerce");
        clientOrg.setStatus(OrganizationStatus.ACTIVE);
        clientOrg = organizationRepository.save(clientOrg);

        Project project = new Project();
        project.setCode("PRJ-FIN-1");
        project.setName("E-Commerce Revamp");
        project.setOrganization(clientOrg);
        project.setStatus(ProjectStatus.ACTIVE);
        project.setBudgetAmount(new BigDecimal("300000.00"));
        project = projectRepository.save(project);

        String adminToken = signIn("ledger.admin@friendship.local");

        // 1. Issue an invoice via Billing API -> Total Revenue = 265500, Pending Receivables = 265500, Cash Balance stays 0!
        MvcResult invRes = mockMvc.perform(post("/api/billing/invoices")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "E-Commerce Milestone 1",
                                "organizationId", clientOrg.getId(),
                                "projectId", project.getId(),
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

        mockMvc.perform(get("/api/admin/finance/overview")
                        .param("period", "MONTHLY")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kpis.totalRevenue").value(265500.0))
                .andExpect(jsonPath("$.kpis.totalMoneyReceived").value(0.0))
                .andExpect(jsonPath("$.kpis.actualAvailableBalance").value(0.0))
                .andExpect(jsonPath("$.kpis.pendingReceivables").value(265500.0))
                .andExpect(jsonPath("$.kpis.netProfit").value(265500.0));

        // 2. Pending verification payment must NOT increase cash balance!
        Payment pendingPay = new Payment();
        pendingPay.setReceiptNumber("PEND-FIN-100");
        pendingPay.setReferenceNumber("UTR-PENDING-1");
        pendingPay.setInvoice(invoiceRepository.findById(invoiceId).orElseThrow());
        pendingPay.setOrganization(clientOrg);
        pendingPay.setPaidAt(Instant.now());
        pendingPay.setAmount(new BigDecimal("50000.00"));
        pendingPay.setCurrency("INR");
        pendingPay.setMethodLabel("NEFT Transfer");
        pendingPay.setStatus("PENDING_VERIFICATION");
        paymentRepository.save(pendingPay);

        mockMvc.perform(get("/api/admin/finance/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(jsonPath("$.kpis.actualAvailableBalance").value(0.0))
                .andExpect(jsonPath("$.kpis.totalMoneyReceived").value(0.0));

        // 3. Record actual invoice payment of 100000 -> Cash increases to 100000, Receivables drop to 165500
        mockMvc.perform(post("/api/billing/invoices/{id}/payments", invoiceId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "amount", 100000.00,
                                "paymentMethodLabel", "HDFC Bank NEFT",
                                "referenceNumber", "NEFT-FIN-1001"
                        ))))
                .andExpect(status().isCreated());

        // 4. Add manual income (+20000) & verify reversal flow later
        MvcResult manualIncomeRes = mockMvc.perform(post("/api/admin/finance/income")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sourceType", "MAINTENANCE",
                                "title", "Monthly Retainer - Nova",
                                "organizationId", clientOrg.getId(),
                                "projectId", project.getId(),
                                "amount", 20000.00,
                                "paymentMethod", "Bank Transfer",
                                "transactionReference", "RET-DEC-2026",
                                "incomeDate", LocalDate.now(attendanceClock).toString(),
                                "status", "PAID"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long manualIncomeId = objectMapper.readTree(manualIncomeRes.getResponse().getContentAsString()).path("id").asLong();

        // 5. Create draft Infrastructure Expense -> edit -> approve -> pay 15000
        MvcResult expRes = mockMvc.perform(post("/api/admin/finance/expenses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("categoryCode", "CLOUD_HOSTING"),
                                Map.entry("title", "AWS EC2 Production Cluster"),
                                Map.entry("vendorName", "Amazon Web Services"),
                                Map.entry("providerName", "AWS"),
                                Map.entry("serviceType", "Cloud Compute"),
                                Map.entry("projectId", project.getId()),
                                Map.entry("expenseDate", LocalDate.now(attendanceClock).toString()),
                                Map.entry("amount", 12000.00),
                                Map.entry("recurring", true),
                                Map.entry("recurrenceCycle", "MONTHLY"),
                                Map.entry("nextRenewalDate", LocalDate.now(attendanceClock).plusDays(15).toString())
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long expenseId = objectMapper.readTree(expRes.getResponse().getContentAsString()).path("id").asLong();

        // Edit draft to 15000 before approval
        mockMvc.perform(put("/api/admin/finance/expenses/{id}", expenseId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("categoryCode", "CLOUD_HOSTING"),
                                Map.entry("title", "AWS EC2 + RDS Cluster"),
                                Map.entry("vendorName", "Amazon Web Services"),
                                Map.entry("providerName", "AWS"),
                                Map.entry("serviceType", "Cloud Compute"),
                                Map.entry("projectId", project.getId()),
                                Map.entry("expenseDate", LocalDate.now(attendanceClock).toString()),
                                Map.entry("amount", 15000.00),
                                Map.entry("recurring", true),
                                Map.entry("recurrenceCycle", "MONTHLY"),
                                Map.entry("nextRenewalDate", LocalDate.now(attendanceClock).plusDays(15).toString())
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(15000.0));

        // Upload attachment proof (<= 10MB PNG)
        MockMultipartFile receipt = new MockMultipartFile(
                "file", "aws-invoice.png", "image/png", "fakepngbytes".getBytes(StandardCharsets.UTF_8));
        MvcResult attRes = mockMvc.perform(multipart("/api/admin/finance/attachments")
                        .file(receipt)
                        .param("entityType", "EXPENSE")
                        .param("entityId", String.valueOf(expenseId))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andReturn();
        Long attachmentId = objectMapper.readTree(attRes.getResponse().getContentAsString()).path("id").asLong();

        mockMvc.perform(get("/api/admin/finance/attachments/{id}/download", attachmentId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().bytes("fakepngbytes".getBytes(StandardCharsets.UTF_8)));

        // Approve then Pay expense
        mockMvc.perform(post("/api/admin/finance/expenses/{id}/approve", expenseId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvalStatus").value("APPROVED"));

        mockMvc.perform(post("/api/admin/finance/expenses/{id}/pay", expenseId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "paymentMethod", "Bank Transfer",
                                "referenceNumber", "AWS-PAY-001"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));

        // 6. Payroll setup + generate + pay 45000
        String currentMonth = YearMonth.now(attendanceClock).toString();
        mockMvc.perform(put("/api/admin/finance/payroll/compensation/{empId}", devUser.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "baseSalary", 40000.00,
                                "defaultAllowances", 5000.00,
                                "defaultDeductions", 0.00,
                                "effectiveFrom", LocalDate.now(attendanceClock).withDayOfMonth(1).toString()
                        ))))
                .andExpect(status().isOk());

        MvcResult payrollRes = mockMvc.perform(post("/api/admin/finance/payroll/generate")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "payMonth", currentMonth,
                                "employeeId", devUser.getId(),
                                "projectId", project.getId()
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.netPay").value(45000.0))
                .andReturn();
        Long payrollId = objectMapper.readTree(payrollRes.getResponse().getContentAsString()).path("id").asLong();

        mockMvc.perform(post("/api/admin/finance/payroll/{id}/pay", payrollId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "paymentMethod", "NEFT Salary Batch",
                                "transactionReference", "SAL-" + currentMonth
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));

        // 7. Reverse the manual income (+20000 -> 0) and confirm balances match exact arithmetic:
        // Total Money Received = 100000.00 (after reversing manual 20000)
        // Total Paid Out = 15000 (AWS) + 45000 (Payroll) = 60000.00
        // Available Cash Balance = 100000 - 60000 = 40000.00
        // Total Revenue = 265500.00, Total Expenses = 60000.00 -> Net Profit = 205500.00
        mockMvc.perform(post("/api/admin/finance/income/{id}/reverse", manualIncomeId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Duplicate test entry"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REFUNDED"));

        mockMvc.perform(get("/api/admin/finance/overview")
                        .param("period", "MONTHLY")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kpis.totalRevenue").value(265500.0))
                .andExpect(jsonPath("$.kpis.totalMoneyReceived").value(100000.0))
                .andExpect(jsonPath("$.kpis.totalExpenses").value(60000.0))
                .andExpect(jsonPath("$.kpis.infrastructureExpenses").value(15000.0))
                .andExpect(jsonPath("$.kpis.employeeSalaryExpenses").value(45000.0))
                .andExpect(jsonPath("$.kpis.actualAvailableBalance").value(40000.0))
                .andExpect(jsonPath("$.kpis.pendingReceivables").value(165500.0))
                .andExpect(jsonPath("$.kpis.netProfit").value(205500.0));

        // 8. Verify EVERY posted journal transaction satisfies SUM(DEBIT) == SUM(CREDIT)
        List<FinancialTransaction> txns = financialTransactionRepository.findAll();
        assertThat(txns).isNotEmpty();
        for (FinancialTransaction txn : txns) {
            var entries = financialEntryRepository.findByTransactionIdOrderByIdAsc(txn.getId());
            BigDecimal debits = entries.stream()
                    .filter(e -> e.getEntryType() == EntryType.DEBIT)
                    .map(e -> e.getAmount())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal credits = entries.stream()
                    .filter(e -> e.getEntryType() == EntryType.CREDIT)
                    .map(e -> e.getAmount())
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            assertThat(debits).isEqualByComparingTo(credits);
        }

        // 9. Verify bank transfer does not alter total available cash, reconciliation works, budgets, projects & exports
        FinancialAccount primaryBank = financialAccountRepository.findByAccountCode("1010").orElseThrow();
        FinancialAccount pettyCash = financialAccountRepository.findByAccountCode("1000").orElseThrow();
        mockMvc.perform(post("/api/admin/finance/accounts/transfer")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fromAccountId", primaryBank.getId(),
                                "toAccountId", pettyCash.getId(),
                                "amount", 5000.00,
                                "description", "Petty cash replenishment"
                        ))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/admin/finance/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(jsonPath("$.kpis.actualAvailableBalance").value(40000.0));

        mockMvc.perform(post("/api/admin/finance/accounts/{id}/reconcile", primaryBank.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "statementDate", LocalDate.now(attendanceClock).toString(),
                                "statementBalance", 35000.00,
                                "notes", "Matched HDFC statement"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECONCILED"))
                .andExpect(jsonPath("$.varianceAmount").value(0.0));

        // 10. Verify Infrastructure, Project Profitability, Budgets, Statements, Audit Logs & PDF/Excel Exports
        mockMvc.perform(get("/api/admin/finance/infrastructure")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actualInfraSpend").value(15000.0));

        mockMvc.perform(get("/api/admin/finance/projects")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].projectCode").value("PRJ-FIN-1"))
                .andExpect(jsonPath("$[0].totalPaymentsReceived").value(100000.0));

        mockMvc.perform(post("/api/admin/finance/budgets")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Infra Monthly Cap",
                                "budgetType", "INFRASTRUCTURE",
                                "categoryCode", "CLOUD_HOSTING",
                                "periodKey", currentMonth,
                                "startDate", LocalDate.now(attendanceClock).withDayOfMonth(1).toString(),
                                "endDate", LocalDate.now(attendanceClock).withDayOfMonth(LocalDate.now(attendanceClock).lengthOfMonth()).toString(),
                                "allocatedAmount", 10000.00
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.overspent").value(true));

        MvcResult pdfRes = mockMvc.perform(get("/api/admin/finance/reports/export")
                        .param("reportType", "PROFIT_LOSS")
                        .param("period", "MONTHLY")
                        .param("format", "PDF")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("application/pdf")))
                .andReturn();
        assertThat(new String(pdfRes.getResponse().getContentAsByteArray(), 0, 4, StandardCharsets.US_ASCII))
                .isEqualTo("%PDF");

        MvcResult xlsxRes = mockMvc.perform(get("/api/admin/finance/reports/export")
                        .param("reportType", "CASH_FLOW")
                        .param("period", "MONTHLY")
                        .param("format", "EXCEL")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.containsString("spreadsheetml")))
                .andReturn();
        byte[] xlsxBytes = xlsxRes.getResponse().getContentAsByteArray();
        assertThat(xlsxBytes.length).isGreaterThan(500);
        assertThat(xlsxBytes[0]).isEqualTo((byte) 'P');
        assertThat(xlsxBytes[1]).isEqualTo((byte) 'K');

        mockMvc.perform(get("/api/admin/finance/audit-logs")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(org.hamcrest.Matchers.greaterThanOrEqualTo(4)));

        // 11. Verify Cash Flow & Profit-Loss endpoints + Payroll cash-out inclusion in monthlySeries
        mockMvc.perform(get("/api/admin/finance/cash-flow")
                        .param("period", "MONTHLY")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cashInflows").value(100000.0))
                .andExpect(jsonPath("$.expenseOutflows").value(15000.0))
                .andExpect(jsonPath("$.payrollOutflows").value(45000.0))
                .andExpect(jsonPath("$.totalOutflows").value(60000.0))
                .andExpect(jsonPath("$.closingAvailableCashBalance").value(40000.0))
                .andExpect(jsonPath("$.monthlySeries[5].cashOut").value(60000.0));

        mockMvc.perform(get("/api/admin/finance/profit-loss")
                        .param("period", "MONTHLY")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recognizedRevenue").value(265500.0))
                .andExpect(jsonPath("$.totalExpenses").value(60000.0))
                .andExpect(jsonPath("$.signedNetProfitLoss").value(205500.0))
                .andExpect(jsonPath("$.actualCashBalance").value(40000.0));

        // 12. Verify Billing Expenses sync & guard preventing hard deletion of approved/posted expenses
        MvcResult legExpRes = mockMvc.perform(post("/api/billing/expenses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "projectId", project.getId(),
                                "category", "MARKETING",
                                "title", "Launch Ad Campaign",
                                "amount", 5000.00,
                                "currency", "INR",
                                "expenseDate", LocalDate.now(attendanceClock).toString(),
                                "status", "APPROVED"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long legacyExpenseId = objectMapper.readTree(legExpRes.getResponse().getContentAsString()).path("id").asLong();

        mockMvc.perform(delete("/api/billing/expenses/{id}", legacyExpenseId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("POSTED_EXPENSE_CANNOT_BE_DELETED"));
    }
}
