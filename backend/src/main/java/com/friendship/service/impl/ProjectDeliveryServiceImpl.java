package com.friendship.service.impl;

import com.friendship.config.AppProperties;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BillingRequests.InvoiceCreateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectPaymentReminderRequest;
import com.friendship.dto.request.DocumentUpsertRequest;
import com.friendship.dto.request.DocumentUpsertRequest.VisibilityPatchRequest;
import com.friendship.dto.request.MilestoneUpsertRequest;
import com.friendship.dto.request.ProjectUpsertRequest;
import com.friendship.dto.request.ProjectUpsertRequest.ProjectMemberInput;
import com.friendship.dto.request.QuotationLineItemRequest;
import com.friendship.dto.response.BillingResponses.InvoiceDto;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectStatusHistoryDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.MilestoneDto;
import com.friendship.dto.response.ProjectActivityDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.VisibilityPartitionedResponse;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Invoice;
import com.friendship.entity.Milestone;
import com.friendship.entity.Organization;
import com.friendship.entity.Project;
import com.friendship.entity.ProjectActivity;
import com.friendship.entity.ProjectMember;
import com.friendship.entity.ProjectStatusHistory;
import com.friendship.entity.User;
import com.friendship.enums.MilestoneStatus;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.PortalScope;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.DuplicateResourceException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.DeliveryMapper;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.ProjectStatusHistoryRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.BillingService;
import com.friendship.service.NotificationService;
import com.friendship.util.FileUploadSecurity;
import com.friendship.util.FileUploadSecurity.ValidatedUpload;
import com.friendship.service.ProjectDeliveryService;
import com.friendship.util.CodeGenerator;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.PathResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ProjectDeliveryServiceImpl implements ProjectDeliveryService {

    private static final Set<String> PROJECT_SORT_FIELDS = Set.of("updatedAt", "createdAt", "name", "status", "progressPercent", "targetEndDate");

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final MilestoneRepository milestoneRepository;
    private final DocumentRecordRepository documentRepository;
    private final ProjectActivityRepository projectActivityRepository;
    private final ProjectStatusHistoryRepository projectStatusHistoryRepository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final DeliveryMapper mapper;
    private final CrmLookupHelper helper;
    private final AppProperties appProperties;
    private final ClientOrganizationResolver clientOrganizationResolver;
    private final NotificationService notificationService;
    private final ProjectPaymentSummaryHelper projectPaymentSummaryHelper;
    private final InvoiceRepository invoiceRepository;
    private final BillingService billingService;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ProjectDto> listProjects(
            String search,
            String status,
            String client,
            Long clientId,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir, "updatedAt", PROJECT_SORT_FIELDS);
        Specification<Project> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (clientId != null) {
                predicates.add(cb.equal(root.get("organization").get("id"), clientId));
            }
            String clientName = helper.trimToNull(client);
            if (clientName != null && !"ALL".equalsIgnoreCase(clientName)) {
                predicates.add(cb.equal(cb.lower(root.get("organization").get("name")), clientName.toLowerCase()));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), ProjectStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("code")), pattern),
                        cb.like(cb.lower(root.get("organization").get("name")), pattern)
                ));
            }
            if (SecurityUtils.isProjectScopedStaffRole()) {
                Long currentUserId = SecurityUtils.requireCurrentUser().getId();
                Subquery<Long> memberSub = query.subquery(Long.class);
                Root<ProjectMember> pmRoot = memberSub.from(ProjectMember.class);
                memberSub.select(pmRoot.get("project").get("id"))
                        .where(cb.equal(pmRoot.get("user").get("id"), currentUserId));
                predicates.add(cb.or(
                        cb.equal(root.get("owner").get("id"), currentUserId),
                        root.get("id").in(memberSub)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<Project> rawPage = projectRepository.findAll(spec, pageable);
        Map<Long, ProjectPaymentSummaryHelper.ProjectPaymentSummary> paymentSummaries =
                projectPaymentSummaryHelper.summarizeByProjects(rawPage.getContent());
        Page<ProjectDto> result = rawPage.map(p -> mapper.toProjectDto(
                p,
                projectMemberRepository.findByProjectIdOrderByIdAsc(p.getId()),
                true,
                paymentSummaries.get(p.getId())
        ));

        boolean writable = SecurityUtils.hasAuthority("projects:write");
        List<String> clientFilters = SecurityUtils.isProjectScopedStaffRole()
                ? projectRepository.findAssignedToUser(SecurityUtils.requireCurrentUser().getId()).stream()
                        .map(p -> p.getOrganization().getName())
                        .distinct()
                        .sorted()
                        .toList()
                : projectRepository.findDistinctClientNames();
        return PagedResponse.of(
                result,
                Map.of("canCreate", writable, "canUpdate", writable, "canManageMilestones", writable),
                null,
                Map.of("clients", clientFilters)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<ProjectDto> getProject(Long id) {
        Project project = findActiveProject(id);
        verifyStaffProjectAccess(project);
        List<ProjectMember> members = projectMemberRepository.findByProjectIdOrderByIdAsc(id);
        boolean writable = SecurityUtils.hasAuthority("projects:write");
        return new CrmDetailResponse<>(
                mapper.toProjectDto(project, members, true, projectPaymentSummaryHelper.summarizeForProject(project)),
                Map.of("canCreate", writable, "canUpdate", writable, "canManageMilestones", writable)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<ProjectDto> createProject(ProjectUpsertRequest request, String ipAddress) {
        String code = helper.trimToNull(request.code());
        if (code != null) {
            code = code.toUpperCase();
            if (projectRepository.existsByCodeIgnoreCase(code)) {
                throw new DuplicateResourceException("Project code '" + code + "' already exists.");
            }
        } else {
            code = CodeGenerator.nextPrefixedCode("PRJ", projectRepository.count() + 1);
        }

        Organization org = resolveProjectOrganization(request);
        Project project = new Project();
        project.setCode(code);
        applyProjectFields(project, request, org);

        Project saved = projectRepository.save(project);
        syncProjectMembers(saved, request);
        recordStatusHistory(saved, null, saved.getStatus(), "Project created");
        recordActivity(saved, "PROJECT_CREATED", "Project initialized: " + saved.getName(), VisibilityScope.INTERNAL_ONLY);
        notifyProjectAssignment(saved, null);
        helper.audit("PROJECT_CREATED", "PROJECT", saved.getId(), ipAddress);

        return getProject(saved.getId());
    }

    @Override
    @Transactional
    public CrmDetailResponse<ProjectDto> updateProject(Long id, ProjectUpsertRequest request, String ipAddress) {
        Project project = findActiveProject(id);
        verifyStaffProjectAccess(project);
        ProjectStatus previousStatus = project.getStatus();
        User previousOwner = project.getOwner();
        String requestedCode = helper.trimToNull(request.code());
        if (requestedCode != null && !requestedCode.equalsIgnoreCase(project.getCode())) {
            if (projectRepository.existsByCodeIgnoreCase(requestedCode)) {
                throw new DuplicateResourceException("Project code '" + requestedCode + "' already exists.");
            }
            project.setCode(requestedCode.toUpperCase());
        }

        Organization org = (request.clientId() != null || request.organizationId() != null || helper.trimToNull(request.clientName()) != null)
                ? resolveProjectOrganization(request)
                : project.getOrganization();

        applyProjectFields(project, request, org);
        if (project.getStatus() == ProjectStatus.COMPLETED && previousStatus != ProjectStatus.COMPLETED) {
            if (project.getCompletedAt() == null) {
                project.setCompletedAt(Instant.now());
            }
            if (SecurityUtils.isCompanyAdmin()) {
                project.setVerifiedBy(helper.getCurrentActorOrNull());
            }
            if (project.getProgressPercent() < 100) {
                project.setProgressPercent(100);
            }
        }
        Project saved = projectRepository.save(project);
        if (request.memberUserIds() != null || request.members() != null) {
            syncProjectMembers(saved, request);
        } else if (saved.getOwner() != null && (previousOwner == null || !previousOwner.getId().equals(saved.getOwner().getId()))) {
            ensureProjectMember(saved, saved.getOwner(), "Project Owner");
        }
        if (previousStatus != saved.getStatus()) {
            recordStatusHistory(saved, previousStatus, saved.getStatus(), "Status updated");
            recordActivity(
                    saved,
                    "STATUS_CHANGED",
                    "Project status changed from " + previousStatus.name() + " to " + saved.getStatus().name(),
                    VisibilityScope.CLIENT_VISIBLE
            );
            notifyProjectStatusChange(saved, previousStatus);
        } else {
            recordActivity(saved, "PROJECT_UPDATED", "Project details updated.", VisibilityScope.INTERNAL_ONLY);
        }
        notifyProjectAssignment(saved, previousOwner);
        helper.audit("PROJECT_UPDATED", "PROJECT", saved.getId(), ipAddress);

        return getProject(saved.getId());
    }

    @Override
    @Transactional
    public CrmDetailResponse<ProjectDto> completeProject(Long id, String note, String ipAddress) {
        if (!SecurityUtils.isCompanyAdmin()) {
            throw new ForbiddenException("Only Company Administrators can verify and complete a project.");
        }
        Project project = findActiveProject(id);
        ProjectStatus previousStatus = project.getStatus();
        project.setStatus(ProjectStatus.COMPLETED);
        project.setProgressPercent(100);
        project.setCompletedAt(Instant.now());
        project.setVerifiedBy(helper.getCurrentActorOrNull());
        Project saved = projectRepository.save(project);

        String resolvedNote = helper.firstNonBlank(note, "Project deliverables and milestones verified and completed by Admin.");
        recordStatusHistory(saved, previousStatus, ProjectStatus.COMPLETED, resolvedNote);
        recordActivity(saved, "PROJECT_COMPLETED", resolvedNote, VisibilityScope.CLIENT_VISIBLE);
        helper.audit("PROJECT_COMPLETED", "PROJECT", saved.getId(), ipAddress);

        if (saved.getOwner() != null) {
            notificationService.notifyUser(
                    saved.getOwner(),
                    PortalScope.ADMIN,
                    "Project completed: " + saved.getName(),
                    "Administrator verified completion for project " + saved.getCode() + ".",
                    "PROJECT",
                    NotificationSeverity.SUCCESS,
                    "PROJECT",
                    saved.getId(),
                    "/admin/projects/" + saved.getId(),
                    "View project"
            );
        }
        if (saved.getOrganization() != null) {
            notificationService.notifyOrganizationClients(
                    saved.getOrganization().getId(),
                    "Project completed: " + saved.getName(),
                    "Your project " + saved.getName() + " (" + saved.getCode() + ") is marked COMPLETED and ready for confirmation.",
                    "PROJECT",
                    NotificationSeverity.SUCCESS,
                    "PROJECT",
                    saved.getId(),
                    "/client/projects/" + saved.getId(),
                    "Review delivery"
            );
        }
        return getProject(saved.getId());
    }

    @Override
    @Transactional
    public Map<String, Object> requestRemainingPayment(
            Long id,
            ProjectPaymentReminderRequest request,
            String ipAddress
    ) {
        Project project = findActiveProject(id);
        verifyStaffProjectAccess(project);

        ProjectPaymentSummaryHelper.ProjectPaymentSummary ps = projectPaymentSummaryHelper.summarizeForProject(project);
        BigDecimal budget = project.getBudgetAmount() != null ? project.getBudgetAmount() : BigDecimal.ZERO;
        BigDecimal advancePaid = ps.advancePaidAmount() != null ? ps.advancePaidAmount() : BigDecimal.ZERO;
        BigDecimal totalPaid = ps.paidAmount() != null ? ps.paidAmount() : BigDecimal.ZERO;
        BigDecimal remaining = ps.remainingAmount() != null ? ps.remainingAmount() : BigDecimal.ZERO;
        if (budget.compareTo(BigDecimal.ZERO) <= 0 || remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException(
                    "NO_REMAINING_PAYMENT",
                    "This project does not have a remaining payment balance due."
            );
        }

        String currency = project.getCurrency() != null && !project.getCurrency().isBlank()
                ? project.getCurrency().trim().toUpperCase()
                : "INR";
        String customNote = request != null ? helper.trimToNull(request.note()) : null;

        Long createdInvoiceId = null;
        String createdInvoiceNumber = null;
        if (Boolean.TRUE.equals(request != null ? request.issueInvoice() : null) && project.getOrganization() != null) {
            BigDecimal openInvBalance = invoiceRepository
                    .findByOrganizationIdOrderByIssueDateDescIdDesc(project.getOrganization().getId())
                    .stream()
                    .filter(inv -> inv.getProject() != null && inv.getProject().getId().equals(project.getId()))
                    .filter(inv -> inv.getPaymentStatus() != PaymentStatus.DRAFT
                            && inv.getPaymentStatus() != PaymentStatus.VOID
                            && inv.getPaymentStatus() != PaymentStatus.CANCELLED)
                    .map(inv -> inv.getBalanceDue() != null ? inv.getBalanceDue() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            BigDecimal toInvoice = remaining.subtract(openInvBalance).max(BigDecimal.ZERO);
            if (toInvoice.compareTo(BigDecimal.ZERO) > 0) {
                LocalDate issueDate = LocalDate.now();
                LocalDate dueDate = request != null && request.dueDate() != null
                        ? request.dueDate()
                        : issueDate.plusDays(7);
                InvoiceCreateRequest invReq = new InvoiceCreateRequest(
                        "Remaining Payment — " + project.getName(),
                        project.getOrganization().getId(),
                        project.getOrganization().getId(),
                        project.getOrganization().getName(),
                        project.getId(),
                        null,
                        null,
                        issueDate,
                        dueDate,
                        currency,
                        PaymentStatus.UNPAID,
                        null,
                        customNote,
                        List.of(new QuotationLineItemRequest(
                                "Remaining Project Balance (" + project.getName() + ")",
                                "Balance payable after advance / previous payments",
                                BigDecimal.ONE,
                                toInvoice,
                                toInvoice,
                                null,
                                "NONE",
                                "NONE"
                        ))
                );
                CrmDetailResponse<InvoiceDto> invRes = billingService.createInvoice(invReq, ipAddress);
                if (invRes.item() != null) {
                    createdInvoiceId = invRes.item().id();
                    createdInvoiceNumber = invRes.item().invoiceNumber();
                }
            }
        }

        String summaryMessage = "Project Budget: " + currency + " " + budget.setScale(2, RoundingMode.HALF_UP)
                + " · Advance Paid: " + currency + " " + advancePaid.setScale(2, RoundingMode.HALF_UP)
                + " · Total Paid: " + currency + " " + totalPaid.setScale(2, RoundingMode.HALF_UP)
                + " · Remaining Balance Due: " + currency + " " + remaining.setScale(2, RoundingMode.HALF_UP)
                + (createdInvoiceNumber != null ? " (Invoice " + createdInvoiceNumber + ")" : "")
                + (customNote != null ? " — " + customNote : "");

        if (project.getOrganization() != null) {
            notificationService.notifyOrganizationClients(
                    project.getOrganization().getId(),
                    "Remaining payment due — " + project.getName(),
                    summaryMessage,
                    "BILLING",
                    NotificationSeverity.WARNING,
                    "PROJECT",
                    project.getId(),
                    "/client/billing?tab=invoices&projectId=" + project.getId(),
                    "Pay Remaining Balance"
            );
        }

        recordActivity(
                project,
                "PAYMENT_REQUESTED",
                "Remaining payment requested from client: " + summaryMessage,
                VisibilityScope.CLIENT_VISIBLE
        );
        helper.audit("PROJECT_PAYMENT_REQUESTED", "PROJECT", project.getId(), ipAddress);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", "Remaining payment request sent to the client.");
        result.put("projectId", project.getId());
        result.put("budgetAmount", budget.setScale(2, RoundingMode.HALF_UP));
        result.put("advancePaidAmount", advancePaid.setScale(2, RoundingMode.HALF_UP));
        result.put("paidAmount", totalPaid.setScale(2, RoundingMode.HALF_UP));
        result.put("remainingAmount", remaining.setScale(2, RoundingMode.HALF_UP));
        result.put("currency", currency);
        result.put("invoiceId", createdInvoiceId);
        result.put("invoiceNumber", createdInvoiceNumber);
        return result;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProjectStatusHistoryDto> listProjectStatusHistory(Long projectId) {
        verifyStaffProjectAccess(findActiveProject(projectId));
        return projectStatusHistoryRepository.findByProjectIdOrderByChangedAtDescIdDesc(projectId).stream()
                .map(h -> new ProjectStatusHistoryDto(
                        h.getId(),
                        projectId,
                        h.getFromStatus() != null ? h.getFromStatus().name() : null,
                        h.getToStatus().name(),
                        h.getChangedBy() != null ? h.getChangedBy().getId() : null,
                        h.getChangedBy() != null ? h.getChangedBy().getFullName() : "System",
                        h.getNote(),
                        h.getChangedAt()
                ))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public VisibilityPartitionedResponse<MilestoneDto> listProjectMilestones(Long projectId) {
        verifyStaffProjectAccess(findActiveProject(projectId));
        List<MilestoneDto> items = milestoneRepository.findByProjectIdOrderByDueDateAscIdAsc(projectId).stream()
                .map(m -> mapper.toMilestoneDto(m, true))
                .toList();
        boolean writable = SecurityUtils.hasAuthority("projects:write");
        return mapper.partitionListResponse(
                items,
                1,
                Math.max(items.size(), 10),
                items.size(),
                1,
                MilestoneDto::visibilityScope,
                null,
                Map.of("canManageMilestones", writable)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<MilestoneDto> createMilestone(
            Long projectId,
            MilestoneUpsertRequest request,
            String ipAddress
    ) {
        Project project = findActiveProject(projectId);
        verifyStaffProjectAccess(project);
        Milestone milestone = new Milestone();
        milestone.setProject(project);
        applyMilestoneFields(milestone, request);

        Milestone saved = milestoneRepository.save(milestone);
        recomputeProjectProgress(project);
        recordActivity(
                project,
                "MILESTONE_CREATED",
                "Milestone added: " + saved.getTitle(),
                saved.getVisibilityScope()
        );
        helper.audit("MILESTONE_CREATED", "MILESTONE", saved.getId(), ipAddress);
        notifyClientIfMilestoneCompleted(project, saved);

        return new CrmDetailResponse<>(
                mapper.toMilestoneDto(saved, true),
                Map.of("canManageMilestones", SecurityUtils.hasAuthority("projects:write"))
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<MilestoneDto> updateMilestone(
            Long projectId,
            Long milestoneId,
            MilestoneUpsertRequest request,
            String ipAddress
    ) {
        Project project = findActiveProject(projectId);
        verifyStaffProjectAccess(project);
        Milestone milestone = milestoneRepository.findByIdAndProjectId(milestoneId, projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Milestone not found."));
        applyMilestoneFields(milestone, request);

        Milestone saved = milestoneRepository.save(milestone);
        recomputeProjectProgress(project);
        recordActivity(
                project,
                "MILESTONE_UPDATED",
                "Milestone updated: " + saved.getTitle() + " (" + saved.getProgressPercent() + "%)",
                saved.getVisibilityScope()
        );
        helper.audit("MILESTONE_UPDATED", "MILESTONE", saved.getId(), ipAddress);
        notifyClientIfMilestoneCompleted(project, saved);

        return new CrmDetailResponse<>(
                mapper.toMilestoneDto(saved, true),
                Map.of("canManageMilestones", SecurityUtils.hasAuthority("projects:write"))
        );
    }

    @Override
    @Transactional(readOnly = true)
    public VisibilityPartitionedResponse<ProjectActivityDto> listProjectActivity(
            Long projectId,
            String visibilityScope,
            Integer page,
            Integer pageSize
    ) {
        verifyStaffProjectAccess(findActiveProject(projectId));
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");

        Page<ProjectActivity> springPage;
        if (visibilityScope != null && !visibilityScope.isBlank() && !"ALL".equalsIgnoreCase(visibilityScope)) {
            VisibilityScope scope = VisibilityScope.valueOf(visibilityScope.trim().toUpperCase());
            springPage = projectActivityRepository.findByProjectIdAndVisibilityScopeOrderByCreatedAtDescIdDesc(
                    projectId, scope, pageable);
        } else {
            springPage = projectActivityRepository.findByProjectIdOrderByCreatedAtDescIdDesc(projectId, pageable);
        }

        Page<ProjectActivityDto> mapped = springPage.map(mapper::toProjectActivityDto);
        return mapper.partitionResponse(mapped, ProjectActivityDto::visibilityScope, null, Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public VisibilityPartitionedResponse<DocumentDto> listDocuments(
            Long projectId,
            String search,
            String visibilityScope,
            String category,
            Integer page,
            Integer pageSize
    ) {
        boolean scopedStaff = SecurityUtils.isProjectScopedStaffRole();
        Set<Long> accessibleProjectIds;
        if (projectId != null) {
            verifyStaffProjectAccess(findActiveProject(projectId));
            accessibleProjectIds = Set.of(projectId);
        } else if (scopedStaff) {
            accessibleProjectIds = projectRepository.findAssignedToUser(SecurityUtils.requireCurrentUser().getId()).stream()
                    .map(Project::getId)
                    .collect(java.util.stream.Collectors.toSet());
        } else {
            accessibleProjectIds = Set.of();
        }

        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");
        Specification<DocumentRecord> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (projectId != null) {
                predicates.add(cb.equal(root.get("project").get("id"), projectId));
            } else if (scopedStaff) {
                if (accessibleProjectIds.isEmpty()) {
                    predicates.add(cb.disjunction());
                } else {
                    predicates.add(root.get("project").get("id").in(accessibleProjectIds));
                }
            }
            if (visibilityScope != null && !visibilityScope.isBlank() && !"ALL".equalsIgnoreCase(visibilityScope)) {
                try {
                    predicates.add(cb.equal(
                            root.get("visibilityScope"),
                            VisibilityScope.valueOf(visibilityScope.trim().toUpperCase())
                    ));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
                predicates.add(cb.equal(cb.upper(root.get("category")), category.trim().toUpperCase()));
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("fileName")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        boolean canWrite = SecurityUtils.hasAuthority("projects:write");
        Page<DocumentDto> mapped = documentRepository.findAll(spec, pageable)
                .map(d -> mapper.toDocumentDto(d, true, canWrite));

        List<Map<String, Object>> projectFilters = (scopedStaff
                ? projectRepository.findAssignedToUser(SecurityUtils.requireCurrentUser().getId())
                : projectRepository.findAll()).stream()
                .filter(p -> p.getDeletedAt() == null)
                .map(p -> Map.<String, Object>of("id", p.getId(), "name", p.getName(), "code", p.getCode()))
                .toList();

        return mapper.partitionResponse(
                mapped,
                DocumentDto::visibilityScope,
                Map.of("projects", projectFilters),
                Map.of("canUploadMetadata", canWrite, "canToggleVisibility", canWrite)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<DocumentDto> registerDocumentMetadata(DocumentUpsertRequest request, String ipAddress) {
        Project project = request.projectId() != null ? findActiveProject(request.projectId()) : null;
        if (project != null) {
            verifyStaffProjectAccess(project);
        }
        Milestone milestone = resolveMilestone(request.milestoneId(), project);
        Organization org = resolveDocumentOrganization(request.organizationId(), project);

        DocumentRecord doc = new DocumentRecord();
        doc.setProject(project);
        doc.setMilestone(milestone);
        doc.setOrganization(org);
        doc.setUploadedBy(helper.getCurrentActorOrNull());
        doc.setTitle(request.title().trim());
        doc.setFileName(request.fileName().trim());
        doc.setStorageKey(helper.trimToNull(request.storageKey()));
        doc.setCategory(helper.firstNonBlank(request.category(), "DELIVERABLE").toUpperCase());
        doc.setVersion(helper.firstNonBlank(request.version(), "1.0"));
        doc.setMimeType(helper.firstNonBlank(request.mimeType(), "application/pdf"));
        doc.setFileSizeBytes(request.fileSizeBytes());
        doc.setFileSizeLabel(helper.trimToNull(request.fileSizeLabel()));
        doc.setVisibilityScope(request.visibilityScope() != null ? request.visibilityScope() : VisibilityScope.INTERNAL_ONLY);
        doc.setDescription(helper.trimToNull(request.description()));
        doc.setInternalNotes(helper.trimToNull(request.internalNotes()));

        DocumentRecord saved = documentRepository.save(doc);
        if (project != null) {
            recordActivity(project, "DOCUMENT_REGISTERED", "Document registered: " + saved.getTitle(), saved.getVisibilityScope());
        }
        helper.audit("DOCUMENT_REGISTERED", "DOCUMENT", saved.getId(), ipAddress);

        boolean canWrite = SecurityUtils.hasAuthority("projects:write");
        return new CrmDetailResponse<>(
                mapper.toDocumentDto(saved, true, canWrite),
                Map.of("canPreview", true, "canDownload", saved.getStorageKey() != null, "canToggleVisibility", canWrite)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<DocumentDto> uploadDocument(
            MultipartFile file,
            Long projectId,
            Long milestoneId,
            String title,
            String category,
            String version,
            VisibilityScope visibilityScope,
            String description,
            String internalNotes,
            String ipAddress
    ) {
        ValidatedUpload validated = FileUploadSecurity.validateUpload(
                file, FileUploadSecurity.DOCUMENT_ALLOWED_EXTENSIONS, FileUploadSecurity.DEFAULT_MAX_BYTES);
        String safeFileName = validated.safeFileName();
        String storageKey = UUID.randomUUID() + "-" + safeFileName;

        Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
        Path target = baseDir.resolve(storageKey).normalize();
        if (!target.startsWith(baseDir)) {
            throw new BusinessRuleException("INVALID_FILE_PATH", "Invalid target file path.");
        }

        try {
            Files.createDirectories(baseDir);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist uploaded document.", ex);
        }

        DocumentUpsertRequest metaRequest = new DocumentUpsertRequest(
                projectId,
                milestoneId,
                null,
                helper.firstNonBlank(title, safeFileName),
                safeFileName,
                storageKey,
                category,
                version,
                validated.safeContentType(),
                file.getSize(),
                null,
                visibilityScope,
                description,
                internalNotes
        );
        return registerDocumentMetadata(metaRequest, ipAddress);
    }

    @Override
    @Transactional
    public CrmDetailResponse<DocumentDto> updateDocumentVisibility(
            Long id,
            VisibilityPatchRequest request,
            String ipAddress
    ) {
        DocumentRecord doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));
        if (doc.getProject() != null) {
            verifyStaffProjectAccess(doc.getProject());
        }
        VisibilityScope previousVisibility = doc.getVisibilityScope();
        doc.setVisibilityScope(request.visibilityScope());
        DocumentRecord saved = documentRepository.save(doc);
        helper.audit("DOCUMENT_VISIBILITY_UPDATED", "DOCUMENT", saved.getId(), ipAddress);
        if (previousVisibility != VisibilityScope.CLIENT_VISIBLE) {
            notifyClientIfDeliverableVisible(saved);
        }

        boolean canWrite = SecurityUtils.hasAuthority("projects:write");
        return new CrmDetailResponse<>(
                mapper.toDocumentDto(saved, true, canWrite),
                Map.of("canPreview", true, "canDownload", saved.getStorageKey() != null, "canToggleVisibility", canWrite)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public DocumentDownload loadDocumentDownload(Long id) {
        DocumentRecord doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));

        // Clients can only download CLIENT_VISIBLE documents belonging to their authorized organizations
        if (SecurityUtils.hasAuthority("client:access") && !SecurityUtils.hasAuthority("projects:read")) {
            if (doc.getVisibilityScope() != VisibilityScope.CLIENT_VISIBLE) {
                throw new ForbiddenException("Document is not visible to clients.");
            }
            Long docOrgId = doc.getOrganization() != null
                    ? doc.getOrganization().getId()
                    : (doc.getProject() != null ? doc.getProject().getOrganization().getId() : null);
            clientOrganizationResolver.verifyOrganizationAccess(docOrgId);
        } else if (SecurityUtils.isProjectScopedStaffRole() && doc.getProject() != null) {
            verifyStaffProjectAccess(doc.getProject());
        }

        String storageKey = helper.trimToNull(doc.getStorageKey());
        if (storageKey == null) {
            throw new ResourceNotFoundException("No downloadable file is attached to this document.");
        }
        Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
        Path resolved = baseDir.resolve(storageKey).normalize();
        if (!resolved.startsWith(baseDir) || !Files.exists(resolved) || !Files.isRegularFile(resolved)) {
            throw new ResourceNotFoundException("Document file is unavailable.");
        }
        return new DocumentDownload(
                new PathResource(resolved),
                doc.getFileName(),
                FileUploadSecurity.sanitizeDownloadMimeType(doc.getMimeType(), doc.getFileName())
        );
    }

    @Override
    @Transactional
    public void deleteProject(Long id, String ipAddress) {
        Project project = findActiveProject(id);
        projectRepository.delete(project);
        projectRepository.flush();
        helper.audit("PROJECT_DELETED", "PROJECT", id, ipAddress);
    }

    @Override
    @Transactional
    public void deleteDocument(Long id, String ipAddress) {
        DocumentRecord doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));
        String storageKey = helper.trimToNull(doc.getStorageKey());
        if (storageKey != null) {
            Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
            Path resolved = baseDir.resolve(storageKey).normalize();
            if (resolved.startsWith(baseDir)) {
                try {
                    Files.deleteIfExists(resolved);
                } catch (IOException ignored) {
                    // Metadata deletion still proceeds if orphaned file cannot be removed
                }
            }
        }
        documentRepository.delete(doc);
        helper.audit("DOCUMENT_DELETED", "DOCUMENT", id, ipAddress);
    }

    private Project findActiveProject(Long id) {
        return projectRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
    }

    private void verifyStaffProjectAccess(Project project) {
        if (project == null || !SecurityUtils.isProjectScopedStaffRole()) {
            return;
        }
        Long currentUserId = SecurityUtils.requireCurrentUser().getId();
        boolean isOwner = project.getOwner() != null && project.getOwner().getId().equals(currentUserId);
        boolean isMember = projectMemberRepository.existsByProjectIdAndUserId(project.getId(), currentUserId);
        if (!isOwner && !isMember) {
            throw new ForbiddenException("You do not have access to this project.");
        }
    }

    private Organization resolveProjectOrganization(ProjectUpsertRequest request) {
        Long orgId = request.clientId() != null ? request.clientId() : request.organizationId();
        if (orgId != null) {
            return organizationRepository.findByIdAndDeletedAtIsNull(orgId)
                    .orElseThrow(() -> new ResourceNotFoundException("Client organization not found."));
        }
        String clientName = helper.trimToNull(request.clientName());
        if (clientName == null) {
            throw new BusinessRuleException("CLIENT_REQUIRED", "Provide clientId or clientName for the project.");
        }
        return organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(clientName)
                .orElseGet(() -> {
                    Organization created = new Organization();
                    created.setName(clientName);
                    created.setIndustry("Technology Services");
                    created.setStatus(OrganizationStatus.ACTIVE);
                    created.setAccountOwner(helper.getCurrentActorOrNull());
                    return organizationRepository.save(created);
                });
    }

    private void applyProjectFields(Project project, ProjectUpsertRequest request, Organization org) {
        project.setName(request.name().trim());
        project.setOrganization(org);
        if (request.ownerId() != null || request.ownerName() != null) {
            project.setOwner(helper.resolveOwner(request.ownerId(), request.ownerName(), false));
        } else if (project.getOwner() == null) {
            project.setOwner(helper.getCurrentActorOrNull());
        }
        project.setStatus(request.status() != null
                ? request.status()
                : (project.getStatus() != null ? project.getStatus() : ProjectStatus.PLANNING));
        project.setStartDate(request.startDate());
        project.setTargetEndDate(request.targetEndDate());
        if (request.progressPercent() != null) {
            project.setProgressPercent(request.progressPercent());
        }
        project.setSummary(helper.trimToNull(request.summary()));
        project.setInternalNotes(helper.trimToNull(request.internalNotes()));
        if (request.budgetAmount() != null) {
            project.setBudgetAmount(request.budgetAmount());
        }
        if (helper.trimToNull(request.currency()) != null) {
            project.setCurrency(request.currency().trim().toUpperCase());
        } else if (project.getCurrency() == null) {
            project.setCurrency("INR");
        }
        if (request.requirementsText() != null) {
            project.setRequirementsText(helper.trimToNull(request.requirementsText()));
        }
    }

    private void ensureProjectMember(Project project, User user, String roleLabel) {
        if (user == null || projectMemberRepository.existsByProjectIdAndUserId(project.getId(), user.getId())) {
            return;
        }
        ProjectMember member = new ProjectMember();
        member.setProject(project);
        member.setUser(user);
        member.setRoleLabel(roleLabel);
        projectMemberRepository.save(member);
    }

    private void recordStatusHistory(Project project, ProjectStatus from, ProjectStatus to, String note) {
        ProjectStatusHistory history = new ProjectStatusHistory();
        history.setProject(project);
        history.setFromStatus(from);
        history.setToStatus(to);
        history.setChangedBy(helper.getCurrentActorOrNull());
        history.setNote(note);
        projectStatusHistoryRepository.save(history);
    }

    private void notifyProjectAssignment(Project project, User previousOwner) {
        User owner = project.getOwner();
        if (owner == null) {
            return;
        }
        if (previousOwner != null && previousOwner.getId().equals(owner.getId())) {
            return;
        }
        User actor = helper.getCurrentActorOrNull();
        if (actor != null && actor.getId().equals(owner.getId())) {
            return;
        }
        notificationService.notifyUser(
                owner,
                PortalScope.ADMIN,
                "Project assigned: " + project.getName(),
                "You have been assigned as Project Manager for " + project.getName() + " (" + project.getCode() + ").",
                "PROJECT",
                NotificationSeverity.INFO,
                "PROJECT",
                project.getId(),
                "/admin/projects/" + project.getId(),
                "Open project"
        );
    }

    private void notifyProjectStatusChange(Project project, ProjectStatus previousStatus) {
        if (project.getOrganization() != null) {
            notificationService.notifyOrganizationClients(
                    project.getOrganization().getId(),
                    "Project status updated: " + project.getName(),
                    "Project status changed from " + previousStatus.name() + " to " + project.getStatus().name() + ".",
                    "PROJECT",
                    project.getStatus() == ProjectStatus.COMPLETED ? NotificationSeverity.SUCCESS : NotificationSeverity.INFO,
                    "PROJECT",
                    project.getId(),
                    "/client/projects/" + project.getId(),
                    "View project"
            );
        }
    }

    private void notifyClientIfMilestoneCompleted(Project project, Milestone milestone) {
        if (project == null || project.getOrganization() == null) {
            return;
        }
        if (milestone.getVisibilityScope() == VisibilityScope.CLIENT_VISIBLE
                && milestone.getStatus() == MilestoneStatus.COMPLETED) {
            notificationService.notifyOrganizationClients(
                    project.getOrganization().getId(),
                    "Milestone completed: " + milestone.getTitle(),
                    "Milestone '" + milestone.getTitle() + "' on project " + project.getName() + " is now completed.",
                    "MILESTONE",
                    NotificationSeverity.SUCCESS,
                    "PROJECT",
                    project.getId(),
                    "/client/projects/" + project.getId(),
                    "View milestones"
            );
        }
    }

    private void notifyClientIfDeliverableVisible(DocumentRecord doc) {
        if (doc == null || doc.getVisibilityScope() != VisibilityScope.CLIENT_VISIBLE) {
            return;
        }
        Long orgId = doc.getOrganization() != null
                ? doc.getOrganization().getId()
                : (doc.getProject() != null && doc.getProject().getOrganization() != null
                        ? doc.getProject().getOrganization().getId()
                        : null);
        if (orgId == null) {
            return;
        }
        notificationService.notifyOrganizationClients(
                orgId,
                "Deliverable shared: " + doc.getTitle(),
                "New deliverable '" + doc.getTitle() + "' has been shared with your organization.",
                "DELIVERABLE",
                NotificationSeverity.INFO,
                "DOCUMENT",
                doc.getId(),
                "/client/documents",
                "View deliverables"
        );
    }

    private void syncProjectMembers(Project project, ProjectUpsertRequest request) {
        projectMemberRepository.deleteByProjectId(project.getId());
        Map<Long, String> roleByUser = new LinkedHashMap<>();

        if (project.getOwner() != null) {
            roleByUser.put(project.getOwner().getId(), "Project Owner");
        }
        if (request.memberUserIds() != null) {
            for (Long uid : request.memberUserIds()) {
                if (uid != null) {
                    roleByUser.putIfAbsent(uid, "Contributor");
                }
            }
        }
        if (request.members() != null) {
            for (ProjectMemberInput input : request.members()) {
                if (input.userId() != null) {
                    roleByUser.put(input.userId(), helper.firstNonBlank(input.roleLabel(), "Contributor"));
                }
            }
        }

        for (Map.Entry<Long, String> entry : roleByUser.entrySet()) {
            User memberUser = userRepository.findByIdAndDeletedAtIsNull(entry.getKey())
                    .orElseThrow(() -> new ResourceNotFoundException("Project team user not found: " + entry.getKey()));
            ProjectMember member = new ProjectMember();
            member.setProject(project);
            member.setUser(memberUser);
            member.setRoleLabel(entry.getValue());
            projectMemberRepository.save(member);
        }
    }

    private void applyMilestoneFields(Milestone milestone, MilestoneUpsertRequest request) {
        milestone.setTitle(request.title().trim());
        milestone.setStatus(request.status() != null
                ? request.status()
                : (milestone.getStatus() != null ? milestone.getStatus() : MilestoneStatus.PLANNED));
        milestone.setDueDate(request.dueDate());
        milestone.setProgressPercent(request.progressPercent() != null ? request.progressPercent() : 0);
        milestone.setVisibilityScope(request.visibilityScope() != null
                ? request.visibilityScope()
                : (milestone.getVisibilityScope() != null ? milestone.getVisibilityScope() : VisibilityScope.INTERNAL_ONLY));
        milestone.setDeliverableSummary(helper.trimToNull(request.deliverableSummary()));
        milestone.setInternalNotes(helper.trimToNull(request.internalNotes()));
    }

    private void recomputeProjectProgress(Project project) {
        List<Milestone> milestones = milestoneRepository.findByProjectIdOrderByDueDateAscIdAsc(project.getId());
        if (milestones.isEmpty()) {
            return;
        }
        int avg = (int) Math.round(milestones.stream()
                .mapToInt(Milestone::getProgressPercent)
                .average()
                .orElse(0.0));
        project.setProgressPercent(Math.max(0, Math.min(100, avg)));
        projectRepository.save(project);
    }

    private Milestone resolveMilestone(Long milestoneId, Project project) {
        if (milestoneId == null) {
            return null;
        }
        if (project != null) {
            return milestoneRepository.findByIdAndProjectId(milestoneId, project.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Milestone not found for project."));
        }
        return milestoneRepository.findById(milestoneId)
                .orElseThrow(() -> new ResourceNotFoundException("Milestone not found."));
    }

    private Organization resolveDocumentOrganization(Long organizationId, Project project) {
        if (organizationId != null) {
            return organizationRepository.findByIdAndDeletedAtIsNull(organizationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        }
        return project != null ? project.getOrganization() : null;
    }

    private void recordActivity(Project project, String action, String summary, VisibilityScope scope) {
        User actor = helper.getCurrentActorOrNull();
        ProjectActivity activity = new ProjectActivity();
        activity.setProject(project);
        activity.setActor(actor);
        activity.setActorName(actor != null ? actor.getFullName() : "System");
        activity.setAction(action);
        activity.setSummary(summary);
        activity.setVisibilityScope(scope != null ? scope : VisibilityScope.INTERNAL_ONLY);
        projectActivityRepository.save(activity);
    }
}
