package com.friendship.service.impl;

import com.friendship.dto.response.AnalyticsResponses.AdminDashboardResponse;
import com.friendship.dto.response.AnalyticsResponses.AdminReportResponse;
import com.friendship.dto.response.AnalyticsResponses.DashboardActivityItem;
import com.friendship.dto.response.AnalyticsResponses.DashboardKpiEntry;
import com.friendship.dto.response.AnalyticsResponses.ReportColumnDto;
import com.friendship.dto.response.AnalyticsResponses.ReportMetricDto;
import com.friendship.dto.response.AnalyticsResponses.ReportSeriesDto;
import com.friendship.dto.response.AnalyticsResponses.SourcePeriodDto;
import com.friendship.entity.AuditLog;
import com.friendship.entity.Enquiry;
import com.friendship.entity.Expense;
import com.friendship.entity.Invoice;
import com.friendship.entity.Lead;
import com.friendship.entity.Milestone;
import com.friendship.entity.Opportunity;
import com.friendship.entity.Project;
import com.friendship.entity.Quotation;
import com.friendship.entity.SupportTicket;
import com.friendship.entity.Task;
import com.friendship.enums.EnquiryStatus;
import com.friendship.enums.LeadStatus;
import com.friendship.enums.MilestoneStatus;
import com.friendship.enums.OpportunityStage;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.ProjectRequestStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.QuotationStatus;
import com.friendship.enums.ReportDomain;
import com.friendship.enums.RoleCode;
import com.friendship.enums.SupportStatus;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.UserStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.EnquiryRepository;
import com.friendship.repository.ExpenseRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.LeadRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.ProjectRequestRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.SupportTicketRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.AnalyticsAndReportsService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AnalyticsAndReportsServiceImpl implements AnalyticsAndReportsService {

    private final EnquiryRepository enquiryRepository;
    private final LeadRepository leadRepository;
    private final OpportunityRepository opportunityRepository;
    private final QuotationRepository quotationRepository;
    private final ProjectRepository projectRepository;
    private final MilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final InvoiceRepository invoiceRepository;
    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final ProjectRequestRepository projectRequestRepository;
    private final ExpenseRepository expenseRepository;

    @Override
    @Transactional(readOnly = true)
    public AdminDashboardResponse getAdminDashboard(String dateRange) {
        DateWindow window = resolveWindow(dateRange, null, null);
        Map<String, DashboardKpiEntry> kpis = new LinkedHashMap<>();

        List<Enquiry> enquiries = enquiryRepository.findAll().stream()
                .filter(e -> e.getDeletedAt() == null && inWindow(e.getCreatedAt(), window))
                .toList();
        List<Lead> leads = leadRepository.findAll().stream()
                .filter(l -> l.getDeletedAt() == null && inWindow(l.getCreatedAt(), window))
                .toList();
        List<Opportunity> openOpps = opportunityRepository.findAll().stream()
                .filter(o -> o.getStage() != OpportunityStage.WON && o.getStage() != OpportunityStage.LOST)
                .toList();
        boolean scopedProjectRole = SecurityUtils.isProjectScopedStaffRole();
        Long currentUserId = SecurityUtils.requireCurrentUser().getId();
        List<Project> allNonDeletedProjects = scopedProjectRole
                ? projectRepository.findAssignedToUser(currentUserId)
                : projectRepository.findAll().stream().filter(p -> p.getDeletedAt() == null).toList();
        List<Project> activeProjects = allNonDeletedProjects.stream()
                .filter(p -> p.getStatus() == ProjectStatus.ACTIVE || p.getStatus() == ProjectStatus.PLANNING)
                .toList();
        long completedProjectsCount = allNonDeletedProjects.stream()
                .filter(p -> p.getStatus() == ProjectStatus.COMPLETED)
                .count();
        List<SupportTicket> openTickets = supportTicketRepository.findAll().stream()
                .filter(t -> t.getStatus() != SupportStatus.RESOLVED && t.getStatus() != SupportStatus.CLOSED)
                .toList();

        java.util.Set<Long> accessibleProjectIds = allNonDeletedProjects.stream()
                .map(Project::getId)
                .collect(java.util.stream.Collectors.toSet());
        List<Task> allScopedTasks = taskRepository.findAll().stream()
                .filter(t -> t.getDeletedAt() == null)
                .filter(t -> !scopedProjectRole
                        || (t.getProject() != null && accessibleProjectIds.contains(t.getProject().getId()))
                        || (t.getAssignee() != null && t.getAssignee().getId().equals(currentUserId)))
                .toList();

        boolean wildcard = SecurityUtils.hasAuthority("*");
        if (wildcard || SecurityUtils.hasAuthority("enquiries:read") || SecurityUtils.hasAuthority("crm:read")) {
            long newCount = enquiries.stream().filter(e -> e.getStatus() == EnquiryStatus.NEW).count();
            kpis.put("enquiries", new DashboardKpiEntry(
                    "Enquiries",
                    enquiries.size(),
                    String.valueOf(enquiries.size()),
                    null,
                    newCount + " awaiting initial review",
                    window.label(),
                    "neutral",
                    "/admin/enquiries"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("crm:read")) {
            long qualified = leads.stream().filter(l -> l.getStatus() == LeadStatus.QUALIFIED).count();
            kpis.put("leads", new DashboardKpiEntry(
                    "Qualified Leads",
                    qualified,
                    String.valueOf(qualified),
                    null,
                    leads.size() + " leads in selected period",
                    window.label(),
                    "up",
                    "/admin/crm"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("opportunities:read") || SecurityUtils.hasAuthority("crm:read")) {
            BigDecimal pipelineTotal = openOpps.stream()
                    .map(o -> o.getAmount() != null ? o.getAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(0, RoundingMode.HALF_UP);
            kpis.put("pipelineValue", new DashboardKpiEntry(
                    "Pipeline Value",
                    pipelineTotal,
                    formatCurrency("INR", pipelineTotal),
                    "INR",
                    openOpps.size() + " open opportunities",
                    "Backend calculated",
                    "up",
                    "/admin/opportunities"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("projects:read")) {
            long inReview = allNonDeletedProjects.stream()
                    .filter(p -> p.getStatus() == ProjectStatus.ON_HOLD)
                    .count();
            kpis.put("activeProjects", new DashboardKpiEntry(
                    "Active Projects",
                    activeProjects.size(),
                    String.valueOf(activeProjects.size()),
                    null,
                    inReview + " on hold / review",
                    "Live delivery portfolio",
                    "neutral",
                    "/admin/projects"
            ));
            kpis.put("totalProjects", new DashboardKpiEntry(
                    "Total Projects",
                    allNonDeletedProjects.size(),
                    String.valueOf(allNonDeletedProjects.size()),
                    null,
                    completedProjectsCount + " completed",
                    "Delivery workspace",
                    "up",
                    "/admin/projects"
            ));
            kpis.put("completedProjects", new DashboardKpiEntry(
                    "Completed Projects",
                    completedProjectsCount,
                    String.valueOf(completedProjectsCount),
                    null,
                    allNonDeletedProjects.size() + " total projects",
                    "Delivered portfolio",
                    "up",
                    "/admin/projects"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("projects:write") || SecurityUtils.hasAuthority("project_requests:read")) {
            long pendingRequests = projectRequestRepository.countByStatus(ProjectRequestStatus.PENDING);
            kpis.put("pendingProjectRequests", new DashboardKpiEntry(
                    "Pending Project Requests",
                    pendingRequests,
                    String.valueOf(pendingRequests),
                    null,
                    "Awaiting admin approval",
                    "Client intake queue",
                    pendingRequests > 0 ? "up" : "neutral",
                    "/admin/project-requests"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("tasks:read")) {
            LocalDate today = LocalDate.now();
            long pendingTasks = allScopedTasks.stream().filter(t -> t.getStatus() == TaskStatus.TODO).count();
            long inProgressTasks = allScopedTasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_PROGRESS).count();
            long underReviewTasks = allScopedTasks.stream().filter(t -> t.getStatus().isReviewState() || t.getStatus() == TaskStatus.TESTING).count();
            long completedTasks = allScopedTasks.stream().filter(t -> t.getStatus().isCompleted()).count();
            long blockedTasks = allScopedTasks.stream().filter(t -> t.getStatus() == TaskStatus.BLOCKED).count();
            long overdueTasks = allScopedTasks.stream()
                    .filter(t -> !t.getStatus().isCompleted() && t.getDueDate() != null && t.getDueDate().isBefore(today))
                    .count();

            kpis.put("totalTasks", new DashboardKpiEntry(
                    "Total Tasks",
                    allScopedTasks.size(),
                    String.valueOf(allScopedTasks.size()),
                    null,
                    inProgressTasks + " in progress, " + underReviewTasks + " under review",
                    "Task board",
                    "neutral",
                    "/admin/tasks"
            ));
            kpis.put("pendingTasks", new DashboardKpiEntry(
                    "Pending Tasks",
                    pendingTasks,
                    String.valueOf(pendingTasks),
                    null,
                    blockedTasks + " blocked, " + overdueTasks + " overdue",
                    "Open backlog",
                    overdueTasks > 0 ? "down" : "neutral",
                    "/admin/tasks"
            ));
            kpis.put("completedTasks", new DashboardKpiEntry(
                    "Completed Tasks",
                    completedTasks,
                    String.valueOf(completedTasks),
                    null,
                    allScopedTasks.size() + " tracked tasks",
                    "Execution velocity",
                    "up",
                    "/admin/tasks"
            ));
            kpis.put("tasksUnderReview", new DashboardKpiEntry(
                    "Tasks Under Review",
                    underReviewTasks,
                    String.valueOf(underReviewTasks),
                    null,
                    "Awaiting manager review",
                    "Review queue",
                    underReviewTasks > 0 ? "up" : "neutral",
                    "/admin/tasks"
            ));
            kpis.put("overdueTasks", new DashboardKpiEntry(
                    "Overdue & Blocked Tasks",
                    overdueTasks,
                    String.valueOf(overdueTasks),
                    null,
                    blockedTasks + " blocked",
                    "Attention needed",
                    overdueTasks > 0 || blockedTasks > 0 ? "down" : "neutral",
                    "/admin/tasks"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("users:read") || SecurityUtils.hasAuthority("team:read")) {
            long totalUsers = userRepository.countByDeletedAtIsNull();
            long activeEmployees = userRepository.countActiveUsersByRole(RoleCode.EMPLOYEE)
                    + userRepository.countActiveUsersByRole(RoleCode.PROJECT_MANAGER)
                    + userRepository.countActiveUsersByRole(RoleCode.DEVELOPER);
            kpis.put("totalEmployees", new DashboardKpiEntry(
                    "Active Staff & Employees",
                    activeEmployees,
                    String.valueOf(activeEmployees),
                    null,
                    totalUsers + " total platform accounts",
                    "Workforce directory",
                    "up",
                    "/admin/team"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("clients:read")) {
            long totalClients = organizationRepository.countByDeletedAtIsNull();
            kpis.put("totalClients", new DashboardKpiEntry(
                    "Total Clients",
                    totalClients,
                    String.valueOf(totalClients),
                    null,
                    "Active client organizations",
                    "Client accounts",
                    "up",
                    "/admin/clients"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("billing:read")) {
            List<Invoice> invoices = invoiceRepository.findAll();
            BigDecimal totalRevenue = invoices.stream()
                    .map(i -> i.getPaidAmount() != null ? i.getPaidAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(0, RoundingMode.HALF_UP);
            BigDecimal pendingPayments = invoices.stream()
                    .filter(i -> i.getPaymentStatus() != PaymentStatus.PAID && i.getPaymentStatus() != PaymentStatus.CANCELLED)
                    .map(i -> i.getBalanceDue() != null ? i.getBalanceDue() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(0, RoundingMode.HALF_UP);
            BigDecimal totalExpenses = expenseRepository.findAll().stream()
                    .map(e -> e.getAmount() != null ? e.getAmount() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add)
                    .setScale(0, RoundingMode.HALF_UP);

            kpis.put("totalRevenue", new DashboardKpiEntry(
                    "Total Revenue",
                    totalRevenue,
                    formatCurrency("INR", totalRevenue),
                    "INR",
                    "Collected across invoices",
                    "Realized billing",
                    "up",
                    "/admin/finance"
            ));
            kpis.put("pendingPayments", new DashboardKpiEntry(
                    "Pending Payments",
                    pendingPayments,
                    formatCurrency("INR", pendingPayments),
                    "INR",
                    "Outstanding invoice balance",
                    "Receivables",
                    pendingPayments.signum() > 0 ? "down" : "neutral",
                    "/admin/finance/invoices"
            ));
            kpis.put("totalExpenses", new DashboardKpiEntry(
                    "Total Expenses",
                    totalExpenses,
                    formatCurrency("INR", totalExpenses),
                    "INR",
                    "Recorded project & ops costs",
                    "Expense ledger",
                    "neutral",
                    "/admin/finance/expenses"
            ));
        }

        if (wildcard || SecurityUtils.hasAuthority("support:read")) {
            long urgentCount = openTickets.stream().filter(t -> t.getPriority() == PriorityLevel.URGENT).count();
            kpis.put("supportWorkload", new DashboardKpiEntry(
                    "Support Workload",
                    openTickets.size(),
                    openTickets.size() + " open",
                    null,
                    urgentCount + " urgent priority",
                    "Active queue",
                    urgentCount > 0 ? "down" : "neutral",
                    "/admin/support"
            ));
        }

        List<Map<String, Object>> trends = buildDashboardTrends(window, enquiries, leads, openOpps, activeProjects);
        List<DashboardActivityItem> recentActivity = auditLogRepository
                .findAll(PageRequest.of(0, 8, Sort.by(Sort.Direction.DESC, "createdAt")))
                .getContent()
                .stream()
                .map(this::toActivityItem)
                .toList();

        return new AdminDashboardResponse(
                window.rangeKey(),
                Instant.now(),
                kpis,
                trends,
                recentActivity
        );
    }

    @Override
    @Transactional(readOnly = true)
    public AdminReportResponse generateReport(
            ReportDomain domain,
            String dateRange,
            LocalDate startDate,
            LocalDate endDate
    ) {
        ReportDomain resolvedDomain = domain != null ? domain : ReportDomain.SALES;
        if (resolvedDomain == ReportDomain.FINANCE
                && !SecurityUtils.hasAuthority("*")
                && !SecurityUtils.hasAuthority("billing:read")) {
            throw new ForbiddenException("Finance reports require billing:read authorization.");
        }

        DateWindow window = resolveWindow(dateRange, startDate, endDate);
        return switch (resolvedDomain) {
            case SALES -> buildSalesReport(window);
            case ENQUIRY -> buildEnquiryReport(window);
            case PROJECT -> buildProjectReport(window);
            case TASK -> buildTaskReport(window);
            case SUPPORT -> buildSupportReport(window);
            case FINANCE -> buildFinanceReport(window);
        };
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] exportReportCsv(
            ReportDomain domain,
            String dateRange,
            LocalDate startDate,
            LocalDate endDate
    ) {
        AdminReportResponse report = generateReport(domain, dateRange, startDate, endDate);
        StringBuilder csv = new StringBuilder();
        List<ReportColumnDto> cols = report.tableColumns();
        csv.append(cols.stream().map(c -> escapeCsv(c.header())).collect(Collectors.joining(","))).append('\n');
        for (Map<String, Object> row : report.tableRows()) {
            String line = cols.stream()
                    .map(c -> escapeCsv(row.get(c.key())))
                    .collect(Collectors.joining(","));
            csv.append(line).append('\n');
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private AdminReportResponse buildSalesReport(DateWindow window) {
        List<Quotation> quotations = quotationRepository.findAll().stream()
                .filter(q -> q.getDeletedAt() == null && inWindow(q.getCreatedAt(), window))
                .toList();
        List<Opportunity> opps = opportunityRepository.findAll().stream()
                .filter(o -> inWindow(o.getCreatedAt(), window))
                .toList();

        BigDecimal quotedTotal = quotations.stream()
                .map(Quotation::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long acceptedCount = quotations.stream().filter(q -> q.getStatus() == QuotationStatus.ACCEPTED).count();
        long sentCount = quotations.stream().filter(q -> q.getStatus() != QuotationStatus.DRAFT).count();
        String conversion = sentCount > 0
                ? String.format(Locale.US, "%.1f%%", (acceptedCount * 100.0) / sentCount)
                : "0.0%";

        List<ReportMetricDto> metrics = List.of(
                new ReportMetricDto("quotedValue", "Quoted Value", formatCurrency("INR", quotedTotal),
                        quotations.size() + " quotations created", window.label(), "up"),
                new ReportMetricDto("acceptedQuotations", "Accepted Quotations", String.valueOf(acceptedCount),
                        conversion + " win ratio vs issued quotes", "Backend calculated", "up"),
                new ReportMetricDto("opportunities", "Pipeline Opportunities", String.valueOf(opps.size()),
                        "Active & won opportunities in period", window.label(), "neutral")
        );

        List<ReportSeriesDto> series = List.of(
                new ReportSeriesDto("quotations", "Quotations", "#1769AA"),
                new ReportSeriesDto("accepted", "Accepted", "#16A6A0")
        );

        List<Map<String, Object>> chartData = bucketCounts(
                window,
                quotations,
                Quotation::getCreatedAt,
                q -> q.getStatus() == QuotationStatus.ACCEPTED,
                "quotations",
                "accepted"
        );

        List<ReportColumnDto> cols = List.of(
                new ReportColumnDto("status", "Quotation Status"),
                new ReportColumnDto("count", "Count"),
                new ReportColumnDto("totalValue", "Server Total")
        );

        List<Map<String, Object>> rows = new ArrayList<>();
        for (QuotationStatus st : QuotationStatus.values()) {
            List<Quotation> group = quotations.stream().filter(q -> q.getStatus() == st).toList();
            if (!group.isEmpty()) {
                BigDecimal sum = group.stream().map(Quotation::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
                rows.add(Map.of(
                        "id", st.name(),
                        "status", st.name(),
                        "count", group.size(),
                        "totalValue", formatCurrency("INR", sum)
                ));
            }
        }

        return reportPayload(ReportDomain.SALES, window, "area", metrics, series, chartData, cols, rows);
    }

    private AdminReportResponse buildEnquiryReport(DateWindow window) {
        List<Enquiry> enquiries = enquiryRepository.findAll().stream()
                .filter(e -> e.getDeletedAt() == null && inWindow(e.getCreatedAt(), window))
                .toList();
        long qualified = enquiries.stream()
                .filter(e -> e.getStatus() == EnquiryStatus.QUALIFIED || e.getStatus() == EnquiryStatus.CONVERTED)
                .count();
        long newCount = enquiries.stream().filter(e -> e.getStatus() == EnquiryStatus.NEW).count();
        String rate = !enquiries.isEmpty()
                ? String.format(Locale.US, "%.1f%%", (qualified * 100.0) / enquiries.size())
                : "0.0%";

        List<ReportMetricDto> metrics = List.of(
                new ReportMetricDto("totalEnquiries", "Total Enquiries", String.valueOf(enquiries.size()),
                        "Inbound channels", window.label(), "up"),
                new ReportMetricDto("qualified", "Qualified / Converted", String.valueOf(qualified),
                        rate + " qualification rate", "Server computed", "up"),
                new ReportMetricDto("awaitingTriage", "Awaiting Triage", String.valueOf(newCount),
                        "Status NEW", "Intake queue", "neutral")
        );

        List<ReportSeriesDto> series = List.of(
                new ReportSeriesDto("enquiries", "Inbound Enquiries", "#1769AA"),
                new ReportSeriesDto("qualified", "Qualified", "#18B6D9")
        );

        List<Map<String, Object>> chartData = bucketCounts(
                window,
                enquiries,
                Enquiry::getCreatedAt,
                e -> e.getStatus() == EnquiryStatus.QUALIFIED || e.getStatus() == EnquiryStatus.CONVERTED,
                "enquiries",
                "qualified"
        );

        List<ReportColumnDto> cols = List.of(
                new ReportColumnDto("source", "Channel"),
                new ReportColumnDto("enquiries", "Enquiries"),
                new ReportColumnDto("qualified", "Qualified"),
                new ReportColumnDto("conversionRate", "Conversion")
        );

        Map<String, List<Enquiry>> bySource = enquiries.stream()
                .collect(Collectors.groupingBy(e -> e.getSource() != null ? e.getSource() : "WEBSITE"));
        List<Map<String, Object>> rows = bySource.entrySet().stream()
                .map(entry -> {
                    long q = entry.getValue().stream()
                            .filter(e -> e.getStatus() == EnquiryStatus.QUALIFIED || e.getStatus() == EnquiryStatus.CONVERTED)
                            .count();
                    String conv = String.format(Locale.US, "%.1f%%", (q * 100.0) / entry.getValue().size());
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", entry.getKey());
                    row.put("source", entry.getKey());
                    row.put("enquiries", entry.getValue().size());
                    row.put("qualified", q);
                    row.put("conversionRate", conv);
                    return row;
                })
                .toList();

        return reportPayload(ReportDomain.ENQUIRY, window, "area", metrics, series, chartData, cols, rows);
    }

    private AdminReportResponse buildProjectReport(DateWindow window) {
        List<Project> projects = projectRepository.findAll().stream()
                .filter(p -> p.getDeletedAt() == null)
                .toList();
        List<Milestone> milestones = milestoneRepository.findAll();

        long active = projects.stream().filter(p -> p.getStatus() == ProjectStatus.ACTIVE).count();
        long completedMs = milestones.stream().filter(m -> m.getStatus() == MilestoneStatus.COMPLETED).count();
        long onHold = projects.stream().filter(p -> p.getStatus() == ProjectStatus.ON_HOLD).count();

        List<ReportMetricDto> metrics = List.of(
                new ReportMetricDto("activeProjects", "Active Projects", String.valueOf(active),
                        projects.size() + " total non-archived projects", "Delivery portfolio", "up"),
                new ReportMetricDto("milestonesCompleted", "Milestones Completed", String.valueOf(completedMs),
                        milestones.size() + " total milestones tracked", "Server progress rollup", "up"),
                new ReportMetricDto("onHoldProjects", "On Hold", String.valueOf(onHold),
                        "Paused / awaiting sign-off", "Portfolio watch", "neutral")
        );

        List<ReportSeriesDto> series = List.of(
                new ReportSeriesDto("projects", "Projects Created", "#1769AA"),
                new ReportSeriesDto("completedMilestones", "Completed Milestones", "#16A6A0")
        );

        List<Map<String, Object>> chartData = bucketCounts(
                window,
                projects.stream().filter(p -> inWindow(p.getCreatedAt(), window)).toList(),
                Project::getCreatedAt,
                p -> p.getStatus() == ProjectStatus.COMPLETED,
                "projects",
                "completedMilestones"
        );

        List<ReportColumnDto> cols = List.of(
                new ReportColumnDto("status", "Project Status"),
                new ReportColumnDto("count", "Projects"),
                new ReportColumnDto("avgProgress", "Avg Progress")
        );

        List<Map<String, Object>> rows = new ArrayList<>();
        for (ProjectStatus st : ProjectStatus.values()) {
            List<Project> group = projects.stream().filter(p -> p.getStatus() == st).toList();
            if (!group.isEmpty()) {
                int avg = (int) Math.round(group.stream().mapToInt(Project::getProgressPercent).average().orElse(0));
                rows.add(Map.of(
                        "id", st.name(),
                        "status", st.name(),
                        "count", group.size(),
                        "avgProgress", avg + "%"
                ));
            }
        }

        return reportPayload(ReportDomain.PROJECT, window, "bar", metrics, series, chartData, cols, rows);
    }

    private AdminReportResponse buildTaskReport(DateWindow window) {
        List<Task> tasks = taskRepository.findAll().stream()
                .filter(t -> t.getDeletedAt() == null)
                .toList();
        LocalDate today = LocalDate.now();
        long done = tasks.stream().filter(t -> t.getStatus().isCompleted()).count();
        long review = tasks.stream()
                .filter(t -> t.getStatus().isReviewState() || t.getStatus() == TaskStatus.TESTING)
                .count();
        long blocked = tasks.stream().filter(t -> t.getStatus() == TaskStatus.BLOCKED).count();

        List<ReportMetricDto> metrics = List.of(
                new ReportMetricDto("tasksCompleted", "Tasks Completed", String.valueOf(done),
                        tasks.size() + " active workflow items", "Engineering throughput", "up"),
                new ReportMetricDto("inReview", "In Review / Testing", String.valueOf(review),
                        "Verification queue", "Active QA", "neutral"),
                new ReportMetricDto("blockedTasks", "Blocked Tasks", String.valueOf(blocked),
                        "Requires unblock attention", "Delivery risk", blocked > 0 ? "down" : "neutral")
        );

        List<ReportSeriesDto> series = List.of(
                new ReportSeriesDto("tasks", "Tasks Created", "#1769AA"),
                new ReportSeriesDto("completed", "Completed", "#16A6A0")
        );

        List<Map<String, Object>> chartData = bucketCounts(
                window,
                tasks.stream().filter(t -> inWindow(t.getCreatedAt(), window)).toList(),
                Task::getCreatedAt,
                t -> t.getStatus().isCompleted(),
                "tasks",
                "completed"
        );

        List<ReportColumnDto> cols = List.of(
                new ReportColumnDto("status", "Task Status"),
                new ReportColumnDto("count", "Count"),
                new ReportColumnDto("overdue", "Overdue")
        );

        List<Map<String, Object>> rows = new ArrayList<>();
        for (TaskStatus st : TaskStatus.values()) {
            List<Task> group = tasks.stream().filter(t -> t.getStatus() == st).toList();
            if (!group.isEmpty()) {
                long overdue = group.stream()
                        .filter(t -> !st.isCompleted() && t.getDueDate() != null && t.getDueDate().isBefore(today))
                        .count();
                rows.add(Map.of(
                        "id", st.name(),
                        "status", st.name(),
                        "count", group.size(),
                        "overdue", overdue
                ));
            }
        }

        return reportPayload(ReportDomain.TASK, window, "bar", metrics, series, chartData, cols, rows);
    }

    private AdminReportResponse buildSupportReport(DateWindow window) {
        List<SupportTicket> tickets = supportTicketRepository.findAll().stream()
                .filter(t -> inWindow(t.getCreatedAt(), window))
                .toList();
        long resolved = tickets.stream()
                .filter(t -> t.getStatus() == SupportStatus.RESOLVED || t.getStatus() == SupportStatus.CLOSED)
                .count();
        long open = tickets.size() - resolved;
        String ratio = !tickets.isEmpty()
                ? String.format(Locale.US, "%.1f%%", (resolved * 100.0) / tickets.size())
                : "100.0%";

        List<ReportMetricDto> metrics = List.of(
                new ReportMetricDto("ticketsOpened", "Tickets Opened", String.valueOf(tickets.size()),
                        "Client support intake", window.label(), "neutral"),
                new ReportMetricDto("ticketsResolved", "Resolved / Closed", String.valueOf(resolved),
                        ratio + " resolution ratio", "Support desk", "up"),
                new ReportMetricDto("openQueue", "Open Backlog", String.valueOf(open),
                        "Pending triage or client reply", "Active queue", open > 0 ? "down" : "neutral")
        );

        List<ReportSeriesDto> series = List.of(
                new ReportSeriesDto("opened", "Opened Tickets", "#1769AA"),
                new ReportSeriesDto("resolved", "Resolved Tickets", "#16A6A0")
        );

        List<Map<String, Object>> chartData = bucketCounts(
                window,
                tickets,
                SupportTicket::getCreatedAt,
                t -> t.getStatus() == SupportStatus.RESOLVED || t.getStatus() == SupportStatus.CLOSED,
                "opened",
                "resolved"
        );

        List<ReportColumnDto> cols = List.of(
                new ReportColumnDto("priority", "Priority"),
                new ReportColumnDto("openCount", "Open"),
                new ReportColumnDto("resolvedCount", "Resolved")
        );

        List<Map<String, Object>> rows = new ArrayList<>();
        for (PriorityLevel pr : PriorityLevel.values()) {
            List<SupportTicket> group = tickets.stream().filter(t -> t.getPriority() == pr).toList();
            if (!group.isEmpty()) {
                long r = group.stream()
                        .filter(t -> t.getStatus() == SupportStatus.RESOLVED || t.getStatus() == SupportStatus.CLOSED)
                        .count();
                rows.add(Map.of(
                        "id", pr.name(),
                        "priority", pr.name(),
                        "openCount", group.size() - r,
                        "resolvedCount", r
                ));
            }
        }

        return reportPayload(ReportDomain.SUPPORT, window, "bar", metrics, series, chartData, cols, rows);
    }

    private AdminReportResponse buildFinanceReport(DateWindow window) {
        List<Invoice> invoices = invoiceRepository.findAll().stream()
                .filter(inv -> inv.getPaymentStatus() != PaymentStatus.DRAFT
                        && inv.getPaymentStatus() != PaymentStatus.VOID
                        && inv.getPaymentStatus() != PaymentStatus.CANCELLED)
                .toList();

        BigDecimal invoiced = invoices.stream().map(Invoice::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal collected = invoices.stream().map(Invoice::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstanding = invoices.stream().map(Invoice::getBalanceDue).reduce(BigDecimal.ZERO, BigDecimal::add);
        String collectedPct = invoiced.compareTo(BigDecimal.ZERO) > 0
                ? String.format(Locale.US, "%.1f%% collected", collected.multiply(BigDecimal.valueOf(100))
                        .divide(invoiced, 1, RoundingMode.HALF_UP).doubleValue())
                : "0.0% collected";

        List<ReportMetricDto> metrics = List.of(
                new ReportMetricDto("invoicedTotal", "Invoiced Total", formatCurrency("INR", invoiced),
                        invoices.size() + " non-draft invoices", "Backend calculated", "up"),
                new ReportMetricDto("collectedAmount", "Collected Payments", formatCurrency("INR", collected),
                        collectedPct, "Settled receipts", "up"),
                new ReportMetricDto("outstandingBalance", "Outstanding Balance", formatCurrency("INR", outstanding),
                        "Pending receivable balance", "Receivables", outstanding.compareTo(BigDecimal.ZERO) > 0 ? "neutral" : "up")
        );

        List<ReportSeriesDto> series = List.of(
                new ReportSeriesDto("invoicedCount", "Invoices Issued", "#1769AA"),
                new ReportSeriesDto("paidCount", "Settled Invoices", "#16A6A0")
        );

        List<Map<String, Object>> chartData = bucketCounts(
                window,
                invoices.stream().filter(i -> inWindow(i.getCreatedAt(), window)).toList(),
                Invoice::getCreatedAt,
                i -> i.getPaymentStatus() == PaymentStatus.PAID,
                "invoicedCount",
                "paidCount"
        );

        List<ReportColumnDto> cols = List.of(
                new ReportColumnDto("status", "Invoice Status"),
                new ReportColumnDto("invoiceCount", "Invoices"),
                new ReportColumnDto("serverTotal", "Server Total"),
                new ReportColumnDto("serverBalance", "Balance Due")
        );

        List<Map<String, Object>> rows = new ArrayList<>();
        for (PaymentStatus st : PaymentStatus.values()) {
            List<Invoice> group = invoices.stream().filter(i -> i.getPaymentStatus() == st).toList();
            if (!group.isEmpty()) {
                BigDecimal tot = group.stream().map(Invoice::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
                BigDecimal bal = group.stream().map(Invoice::getBalanceDue).reduce(BigDecimal.ZERO, BigDecimal::add);
                rows.add(Map.of(
                        "id", st.name(),
                        "status", st.name(),
                        "invoiceCount", group.size(),
                        "serverTotal", formatCurrency("INR", tot),
                        "serverBalance", formatCurrency("INR", bal)
                ));
            }
        }

        return reportPayload(ReportDomain.FINANCE, window, "area", metrics, series, chartData, cols, rows);
    }

    private AdminReportResponse reportPayload(
            ReportDomain domain,
            DateWindow window,
            String chartType,
            List<ReportMetricDto> metrics,
            List<ReportSeriesDto> series,
            List<Map<String, Object>> chartData,
            List<ReportColumnDto> tableColumns,
            List<Map<String, Object>> tableRows
    ) {
        Instant now = Instant.now();
        return new AdminReportResponse(
                domain.name(),
                window.rangeKey(),
                new SourcePeriodDto(window.label(), window.startDate().toString(), window.endDate().toString()),
                now,
                now,
                chartType,
                metrics,
                series,
                chartData,
                tableColumns,
                tableRows,
                Map.of("canExport", true, "exportFormats", List.of("CSV"))
        );
    }

    private <T> List<Map<String, Object>> bucketCounts(
            DateWindow window,
            List<T> items,
            Function<T, Instant> timestampFn,
            java.util.function.Predicate<T> secondaryFilter,
            String totalKey,
            String secondaryKey
    ) {
        int bucketCount = 4;
        long totalSeconds = Math.max(86400L, window.endInstant().getEpochSecond() - window.startInstant().getEpochSecond());
        long bucketSeconds = Math.max(1L, totalSeconds / bucketCount);

        List<Map<String, Object>> points = new ArrayList<>();
        for (int i = 0; i < bucketCount; i++) {
            Instant bStart = window.startInstant().plusSeconds(i * bucketSeconds);
            Instant bEnd = (i == bucketCount - 1) ? window.endInstant().plusSeconds(1) : window.startInstant().plusSeconds((i + 1) * bucketSeconds);

            long total = items.stream()
                    .filter(item -> {
                        Instant ts = timestampFn.apply(item);
                        return ts != null && !ts.isBefore(bStart) && ts.isBefore(bEnd);
                    })
                    .count();
            long secondary = items.stream()
                    .filter(item -> {
                        Instant ts = timestampFn.apply(item);
                        return ts != null && !ts.isBefore(bStart) && ts.isBefore(bEnd) && secondaryFilter.test(item);
                    })
                    .count();

            Map<String, Object> point = new LinkedHashMap<>();
            point.put("period", "Period " + (i + 1));
            point.put(totalKey, total);
            point.put(secondaryKey, secondary);
            points.add(point);
        }
        return points;
    }

    private List<Map<String, Object>> buildDashboardTrends(
            DateWindow window,
            List<Enquiry> enquiries,
            List<Lead> leads,
            List<Opportunity> opps,
            List<Project> projects
    ) {
        int bucketCount = 4;
        long totalSeconds = Math.max(86400L, window.endInstant().getEpochSecond() - window.startInstant().getEpochSecond());
        long bucketSeconds = Math.max(1L, totalSeconds / bucketCount);

        List<Map<String, Object>> trends = new ArrayList<>();
        for (int i = 0; i < bucketCount; i++) {
            Instant bStart = window.startInstant().plusSeconds(i * bucketSeconds);
            Instant bEnd = (i == bucketCount - 1) ? window.endInstant().plusSeconds(1) : window.startInstant().plusSeconds((i + 1) * bucketSeconds);

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("period", "Week " + (i + 1));
            row.put("enquiries", countInBucket(enquiries, Enquiry::getCreatedAt, bStart, bEnd));
            row.put("leads", countInBucket(leads, Lead::getCreatedAt, bStart, bEnd));
            row.put("opportunities", countInBucket(opps, Opportunity::getCreatedAt, bStart, bEnd));
            row.put("projects", countInBucket(projects, Project::getCreatedAt, bStart, bEnd));
            trends.add(row);
        }
        return trends;
    }

    private <T> long countInBucket(List<T> list, Function<T, Instant> tsFn, Instant start, Instant end) {
        return list.stream()
                .filter(item -> {
                    Instant ts = tsFn.apply(item);
                    return ts != null && !ts.isBefore(start) && ts.isBefore(end);
                })
                .count();
    }

    private DashboardActivityItem toActivityItem(AuditLog log) {
        String entityType = log.getEntityType() != null ? log.getEntityType() : "SYSTEM";
        String target = switch (entityType.toUpperCase()) {
            case "ENQUIRY" -> "/admin/enquiries";
            case "OPPORTUNITY" -> "/admin/opportunities";
            case "PROJECT", "MILESTONE", "DELIVERABLE_APPROVAL" -> "/admin/projects";
            case "SUPPORT_TICKET" -> "/admin/support";
            case "INVOICE", "PAYMENT" -> "/admin/finance/invoices";
            case "USER" -> "/admin/users";
            default -> "/admin";
        };
        return new DashboardActivityItem(
                String.valueOf(log.getId()),
                entityType.toLowerCase(),
                log.getAction().replace('_', ' '),
                entityType + (log.getEntityId() != null ? " #" + log.getEntityId() : ""),
                log.getActorEmail() != null ? log.getActorEmail() : "System",
                log.getAction(),
                log.getCreatedAt(),
                target
        );
    }

    private DateWindow resolveWindow(String rawRange, LocalDate customStart, LocalDate customEnd) {
        String normalized = rawRange == null || rawRange.isBlank() ? "30d" : rawRange.trim().toLowerCase();
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate startDate;
        LocalDate endDate = today;
        String label;

        switch (normalized) {
            case "7d" -> {
                startDate = today.minusDays(7);
                label = "Last 7 days (" + startDate + " to " + endDate + ")";
            }
            case "90d" -> {
                startDate = today.minusDays(90);
                label = "Last 90 days (" + startDate + " to " + endDate + ")";
            }
            case "ytd" -> {
                startDate = today.withDayOfYear(1);
                label = "Year to date (" + startDate + " to " + endDate + ")";
            }
            case "custom" -> {
                startDate = customStart != null ? customStart : today.minusDays(30);
                endDate = customEnd != null ? customEnd : today;
                if (endDate.isBefore(startDate)) {
                    throw new BusinessRuleException("INVALID_DATE_RANGE", "End date cannot be before start date.");
                }
                label = "Custom (" + startDate + " to " + endDate + ")";
            }
            default -> {
                normalized = "30d";
                startDate = today.minusDays(30);
                label = "Last 30 days (" + startDate + " to " + endDate + ")";
            }
        }

        Instant startInstant = startDate.atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant endInstant = endDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        return new DateWindow(normalized, label, startDate, endDate, startInstant, endInstant);
    }

    private boolean inWindow(Instant ts, DateWindow window) {
        return ts != null && !ts.isBefore(window.startInstant()) && ts.isBefore(window.endInstant());
    }

    private String formatCurrency(String currency, BigDecimal amount) {
        NumberFormat nf = NumberFormat.getNumberInstance(Locale.US);
        nf.setMaximumFractionDigits(2);
        return ("INR".equalsIgnoreCase(currency) ? "₹" : currency + " ") + nf.format(amount);
    }

    private String escapeCsv(Object val) {
        String s = val != null ? String.valueOf(val) : "";
        return "\"" + s.replace("\"", "\"\"") + "\"";
    }

    private record DateWindow(
            String rangeKey,
            String label,
            LocalDate startDate,
            LocalDate endDate,
            Instant startInstant,
            Instant endInstant
    ) {
    }
}
