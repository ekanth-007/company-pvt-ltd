package com.friendship.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BillingRequests.ClientPaymentSubmissionRequest;
import com.friendship.dto.request.ClientRequests.ApprovalCreateRequest;
import com.friendship.dto.request.ClientRequests.ApprovalDecisionRequest;
import com.friendship.dto.request.ClientRequests.ClientProfileUpdateRequest;
import com.friendship.dto.response.ClientCommercialResponses.ClientApprovalDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientContractViewDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientInvoiceViewDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientPaymentRecordDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientProjectPaymentBalanceDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientQuotationViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientDashboardResponse;
import com.friendship.dto.response.ClientPortalResponses.ClientDashboardSummaryDto;
import com.friendship.dto.response.ClientPortalResponses.ClientDocumentViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientMilestoneViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientOrgSummaryDto;
import com.friendship.dto.response.ClientPortalResponses.ClientProfileDto;
import com.friendship.dto.response.ClientPortalResponses.ClientProjectDetailResponse;
import com.friendship.dto.response.ClientPortalResponses.ClientProjectSummaryDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.entity.Contract;
import com.friendship.entity.DeliverableApproval;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Invoice;
import com.friendship.entity.Milestone;
import com.friendship.entity.Opportunity;
import com.friendship.entity.Organization;
import com.friendship.entity.OrganizationSetting;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.ProjectActivity;
import com.friendship.entity.Quotation;
import com.friendship.entity.QuotationVersion;
import com.friendship.entity.User;
import com.friendship.enums.ApprovalStatus;
import com.friendship.enums.ContractStatus;
import com.friendship.enums.MilestoneStatus;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.OpportunityStage;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.PortalScope;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.QuotationStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.AuthMapper;
import com.friendship.mapper.BillingAndSettingsMapper;
import com.friendship.modules.payments.service.PaymentGatewayContext;
import com.friendship.mapper.PortalAndSupportMapper;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.DeliverableApprovalRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.InvoiceItemRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OrganizationSettingRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.ClientManagementService;
import com.friendship.service.ClientManagementService.ContractDownload;
import com.friendship.service.ClientPortalService;
import com.friendship.service.NotificationService;
import com.friendship.service.ProjectDeliveryService;
import com.friendship.service.ProjectDeliveryService.DocumentDownload;
import com.friendship.util.CodeGenerator;
import com.friendship.util.PaginationUtils;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ClientPortalServiceImpl implements ClientPortalService {

    private static final Set<QuotationStatus> CLIENT_VISIBLE_QUOTATION_STATUSES = Set.of(
            QuotationStatus.SENT,
            QuotationStatus.ACCEPTED,
            QuotationStatus.REJECTED,
            QuotationStatus.EXPIRED
    );

    private final ClientOrganizationResolver orgResolver;
    private final ProjectRepository projectRepository;
    private final MilestoneRepository milestoneRepository;
    private final DocumentRecordRepository documentRepository;
    private final ProjectActivityRepository projectActivityRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final QuotationRepository quotationRepository;
    private final QuotationVersionRepository quotationVersionRepository;
    private final OpportunityRepository opportunityRepository;
    private final ContractRepository contractRepository;
    private final ClientManagementService clientManagementService;
    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final PaymentRepository paymentRepository;
    private final DeliverableApprovalRepository approvalRepository;
    private final NotificationRepository notificationRepository;
    private final OrganizationSettingRepository organizationSettingRepository;
    private final UserRepository userRepository;
    private final ProjectDeliveryService projectDeliveryService;
    private final NotificationService notificationService;
    private final PortalAndSupportMapper mapper;
    private final BillingAndSettingsMapper billingMapper;
    private final AuthMapper authMapper;
    private final CrmLookupHelper helper;
    private final ProjectPaymentSummaryHelper projectPaymentSummaryHelper;

    @Override
    @Transactional(readOnly = true)
    public ClientDashboardResponse getDashboard(Long organizationId, Long projectId) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<Organization> orgs = orgResolver.resolveOrganizationsForUser(userId);
        List<ClientOrgSummaryDto> orgDtos = orgs.stream().map(mapper::toClientOrgSummaryDto).toList();

        if (organizationId != null) {
            orgResolver.verifyOrganizationAccess(organizationId);
        }
        Long selectedOrgId = organizationId != null
                ? organizationId
                : (orgs.isEmpty() ? null : orgs.get(0).getId());

        Set<Long> allowedOrgIds = orgs.stream()
                .map(Organization::getId)
                .collect(java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new));

        List<Project> allOrgProjects = allowedOrgIds.stream()
                .flatMap(oid -> projectRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(oid).stream())
                .toList();

        List<Project> scopedProjects = selectedOrgId != null
                ? allOrgProjects.stream().filter(p -> p.getOrganization().getId().equals(selectedOrgId)).toList()
                : allOrgProjects;

        Map<Long, ProjectPaymentSummaryHelper.ProjectPaymentSummary> paymentSummaries =
                projectPaymentSummaryHelper.summarizeByProjects(scopedProjects);
        List<ClientProjectSummaryDto> projectDtos = scopedProjects.stream()
                .map(p -> toClientProjectSummary(p, paymentSummaries.get(p.getId())))
                .toList();

        ClientProjectSummaryDto selectedProject = null;
        if (projectId != null) {
            Project explicitProject = projectRepository.findByIdAndDeletedAtIsNull(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
            orgResolver.verifyOrganizationAccess(explicitProject.getOrganization().getId());
            selectedProject = toClientProjectSummary(
                    explicitProject,
                    projectPaymentSummaryHelper.summarizeForProject(explicitProject)
            );
        } else if (!projectDtos.isEmpty()) {
            selectedProject = projectDtos.get(0);
        }

        List<ClientMilestoneViewDto> milestones = List.of();
        List<ClientDocumentViewDto> recentDeliverables = List.of();
        if (selectedProject != null) {
            Long selProjId = selectedProject.id();
            milestones = milestoneRepository
                    .findByProjectIdAndVisibilityScopeOrderByDueDateAscIdAsc(selProjId, VisibilityScope.CLIENT_VISIBLE)
                    .stream()
                    .map(mapper::toClientMilestoneViewDto)
                    .toList();
            recentDeliverables = documentRepository
                    .findByProjectIdAndVisibilityScopeOrderByCreatedAtDesc(selProjId, VisibilityScope.CLIENT_VISIBLE)
                    .stream()
                    .limit(10)
                    .map(mapper::toClientDocumentViewDto)
                    .toList();
        }

        long activeProjectsCount = projectDtos.stream()
                .filter(p -> "ACTIVE".equals(p.status()) || "PLANNING".equals(p.status()))
                .count();
        long completedMilestonesCount = milestones.stream()
                .filter(m -> MilestoneStatus.COMPLETED.name().equals(m.status()))
                .count();
        long unreadNotifications = notificationRepository.countByRecipientIdAndPortalScopeAndReadFalse(
                userId, PortalScope.CLIENT);

        ClientDashboardSummaryDto summary = new ClientDashboardSummaryDto(
                activeProjectsCount,
                completedMilestonesCount,
                milestones.size(),
                recentDeliverables.size(),
                unreadNotifications
        );

        return new ClientDashboardResponse(
                orgDtos,
                projectDtos,
                selectedOrgId,
                selectedProject != null ? selectedProject.id() : null,
                selectedProject,
                milestones,
                recentDeliverables,
                summary
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientProjectSummaryDto> listProjects(
            Long organizationId,
            String search,
            String status,
            Integer page,
            Integer pageSize
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<Organization> orgs = orgResolver.resolveOrganizationsForUser(userId);
        if (organizationId != null) {
            orgResolver.verifyOrganizationAccess(organizationId);
        }

        List<Long> targetOrgIds = organizationId != null
                ? List.of(organizationId)
                : orgs.stream().map(Organization::getId).toList();

        String needle = helper.trimToNull(search);
        String upperStatus = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";

        List<Project> filteredProjects = targetOrgIds.stream()
                .flatMap(oid -> projectRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(oid).stream())
                .filter(p -> "ALL".equals(upperStatus) || p.getStatus().name().equals(upperStatus))
                .filter(p -> {
                    if (needle == null) return true;
                    String q = needle.toLowerCase();
                    return p.getName().toLowerCase().contains(q)
                            || p.getCode().toLowerCase().contains(q)
                            || p.getOrganization().getName().toLowerCase().contains(q);
                })
                .toList();
        Map<Long, ProjectPaymentSummaryHelper.ProjectPaymentSummary> paymentSummaries =
                projectPaymentSummaryHelper.summarizeByProjects(filteredProjects);
        List<ClientProjectSummaryDto> filtered = filteredProjects.stream()
                .map(p -> toClientProjectSummary(p, paymentSummaries.get(p.getId())))
                .toList();

        Map<String, Object> filters = Map.of(
                "organizations", orgs.stream().map(mapper::toClientOrgSummaryDto).toList()
        );
        return toInMemoryPage(filtered, page, pageSize, filters);
    }

    @Override
    @Transactional(readOnly = true)
    public ClientProjectDetailResponse getProject(Long id) {
        Project project = projectRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        orgResolver.verifyOrganizationAccess(project.getOrganization().getId());

        List<ClientMilestoneViewDto> milestones = milestoneRepository
                .findByProjectIdAndVisibilityScopeOrderByDueDateAscIdAsc(id, VisibilityScope.CLIENT_VISIBLE)
                .stream()
                .map(mapper::toClientMilestoneViewDto)
                .toList();
        List<ClientDocumentViewDto> deliverables = documentRepository
                .findByProjectIdAndVisibilityScopeOrderByCreatedAtDesc(id, VisibilityScope.CLIENT_VISIBLE)
                .stream()
                .map(mapper::toClientDocumentViewDto)
                .toList();

        return new ClientProjectDetailResponse(
                toClientProjectSummary(project, projectPaymentSummaryHelper.summarizeForProject(project)),
                milestones,
                deliverables
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientDocumentViewDto> listDocuments(
            Long organizationId,
            Long projectId,
            String category,
            String search,
            Integer page,
            Integer pageSize
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<Organization> orgs = orgResolver.resolveOrganizationsForUser(userId);
        if (organizationId != null) {
            orgResolver.verifyOrganizationAccess(organizationId);
        }
        Set<Long> allowedOrgIds = organizationId != null
                ? Set.of(organizationId)
                : orgs.stream().map(Organization::getId).collect(java.util.stream.Collectors.toSet());

        if (projectId != null) {
            Project project = projectRepository.findByIdAndDeletedAtIsNull(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
            orgResolver.verifyOrganizationAccess(project.getOrganization().getId());
        }

        String catFilter = helper.trimToNull(category);
        String needle = helper.trimToNull(search);

        List<ClientDocumentViewDto> docs = allowedOrgIds.stream()
                .flatMap(oid -> documentRepository.findByOrganizationIdAndVisibilityScopeOrderByCreatedAtDesc(
                        oid, VisibilityScope.CLIENT_VISIBLE).stream())
                .filter(d -> d.getVisibilityScope() == VisibilityScope.CLIENT_VISIBLE)
                .filter(d -> projectId == null || (d.getProject() != null && d.getProject().getId().equals(projectId)))
                .filter(d -> catFilter == null || "ALL".equalsIgnoreCase(catFilter)
                        || d.getCategory().equalsIgnoreCase(catFilter))
                .filter(d -> {
                    if (needle == null) return true;
                    String q = needle.toLowerCase();
                    return d.getTitle().toLowerCase().contains(q)
                            || d.getFileName().toLowerCase().contains(q)
                            || (d.getProject() != null && d.getProject().getName().toLowerCase().contains(q));
                })
                .sorted(Comparator.comparing(DocumentRecord::getCreatedAt).reversed())
                .map(mapper::toClientDocumentViewDto)
                .toList();

        return toInMemoryPage(docs, page, pageSize, Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public DocumentDownload downloadClientDocument(Long id) {
        DocumentRecord doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document not found."));
        Long orgId = doc.getOrganization() != null
                ? doc.getOrganization().getId()
                : (doc.getProject() != null ? doc.getProject().getOrganization().getId() : null);
        orgResolver.verifyOrganizationAccess(orgId);
        if (doc.getVisibilityScope() != VisibilityScope.CLIENT_VISIBLE) {
            throw new ForbiddenException("Document is restricted to internal staff.");
        }
        return projectDeliveryService.loadDocumentDownload(id);
    }

    @Override
    @Transactional(readOnly = true)
    public ClientProfileDto getProfile() {
        Long currentUserId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return toClientProfileDto(user);
    }

    @Override
    @Transactional
    public ClientProfileDto updateProfile(ClientProfileUpdateRequest request, String ipAddress) {
        Long currentUserId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (helper.trimToNull(request.contactName()) != null) {
            user.setFullName(request.contactName().trim());
        }
        if (request.phone() != null) {
            user.setPhone(helper.trimToNull(request.phone()));
        }
        if (request.jobTitle() != null) {
            user.setJobTitle(helper.trimToNull(request.jobTitle()));
        }
        if (helper.trimToNull(request.timezone()) != null) {
            user.setTimezone(request.timezone().trim());
        }

        Map<String, Boolean> prefs = new LinkedHashMap<>(readClientPreferences(user.getPreferencesJson()));
        if (request.notifyMilestoneUpdates() != null) {
            prefs.put("notifyMilestoneUpdates", request.notifyMilestoneUpdates());
        }
        if (request.notifyDeliverableShared() != null) {
            prefs.put("notifyDeliverableShared", request.notifyDeliverableShared());
        }
        if (request.notifyApprovalRequests() != null) {
            prefs.put("notifyApprovalRequests", request.notifyApprovalRequests());
        }
        if (request.notifyBillingUpdates() != null) {
            prefs.put("notifyBillingUpdates", request.notifyBillingUpdates());
        }
        if (request.notifySupportReplies() != null) {
            prefs.put("notifySupportReplies", request.notifySupportReplies());
        }
        user.setPreferencesJson(authMapper.writePreferences(prefs));

        User saved = userRepository.save(user);
        helper.audit("CLIENT_PROFILE_UPDATED", "USER", saved.getId(), ipAddress);
        return toClientProfileDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientQuotationViewDto> listQuotations(
            String search,
            String status,
            Integer page,
            Integer pageSize
    ) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        String needle = helper.trimToNull(search);
        String upperStatus = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";

        List<ClientQuotationViewDto> quotations = allowedOrgIds.stream()
                .flatMap(oid -> quotationRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(oid).stream())
                .filter(q -> CLIENT_VISIBLE_QUOTATION_STATUSES.contains(q.getStatus()))
                .filter(q -> "ALL".equals(upperStatus) || q.getStatus().name().equals(upperStatus))
                .filter(q -> {
                    if (needle == null) return true;
                    String s = needle.toLowerCase();
                    return q.getQuotationNumber().toLowerCase().contains(s)
                            || q.getTitle().toLowerCase().contains(s)
                            || q.getOrganization().getName().toLowerCase().contains(s);
                })
                .sorted(Comparator.comparing(Quotation::getUpdatedAt).reversed())
                .map(q -> mapper.toClientQuotationViewDto(q, q.getItems()))
                .toList();

        return toInMemoryPage(quotations, page, pageSize, Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientContractViewDto> listContracts(
            String search,
            String status,
            Integer page,
            Integer pageSize
    ) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        String needle = helper.trimToNull(search);
        String upperStatus = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";

        List<ClientContractViewDto> contracts = allowedOrgIds.stream()
                .flatMap(oid -> contractRepository.findByOrganizationIdOrderByCreatedAtDesc(oid).stream())
                .filter(c -> c.getStatus() != ContractStatus.DRAFT)
                .filter(c -> "ALL".equals(upperStatus) || c.getStatus().name().equals(upperStatus))
                .filter(c -> {
                    if (needle == null) return true;
                    String s = needle.toLowerCase();
                    return c.getContractNumber().toLowerCase().contains(s)
                            || c.getTitle().toLowerCase().contains(s)
                            || c.getContractType().toLowerCase().contains(s);
                })
                .sorted(Comparator.comparing(Contract::getCreatedAt).reversed())
                .map(mapper::toClientContractViewDto)
                .toList();

        return toInMemoryPage(contracts, page, pageSize, Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public ContractDownload downloadClientContract(Long id) {
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract not found."));
        orgResolver.verifyOrganizationAccess(contract.getOrganization().getId());
        if (contract.getStatus() == ContractStatus.DRAFT) {
            throw new ResourceNotFoundException("Contract not found.");
        }
        return clientManagementService.loadContractDocument(id);
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> listInvoices(
            String search,
            String paymentStatus,
            Integer page,
            Integer pageSize
    ) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        String needle = helper.trimToNull(search);
        String upperStatus = paymentStatus != null && !paymentStatus.isBlank()
                ? paymentStatus.trim().toUpperCase()
                : "ALL";

        List<Invoice> visibleInvoices = allowedOrgIds.stream()
                .flatMap(oid -> invoiceRepository.findByOrganizationIdOrderByIssueDateDescIdDesc(oid).stream())
                .filter(inv -> inv.getPaymentStatus() != PaymentStatus.DRAFT)
                .toList();

        BigDecimal totalInvoiced = BigDecimal.ZERO;
        BigDecimal totalPaid = BigDecimal.ZERO;
        BigDecimal outstandingBalance = BigDecimal.ZERO;
        String currency = "INR";
        for (Invoice inv : visibleInvoices) {
            if (inv.getPaymentStatus() == PaymentStatus.VOID || inv.getPaymentStatus() == PaymentStatus.CANCELLED) {
                continue;
            }
            currency = inv.getCurrency();
            totalInvoiced = totalInvoiced.add(inv.getGrandTotal());
            totalPaid = totalPaid.add(inv.getPaidAmount());
            outstandingBalance = outstandingBalance.add(inv.getBalanceDue());
        }

        List<ClientInvoiceViewDto> filtered = visibleInvoices.stream()
                .filter(inv -> "ALL".equals(upperStatus) || inv.getPaymentStatus().name().equals(upperStatus))
                .filter(inv -> {
                    if (needle == null) return true;
                    String s = needle.toLowerCase();
                    return inv.getInvoiceNumber().toLowerCase().contains(s)
                            || inv.getTitle().toLowerCase().contains(s)
                            || (inv.getProject() != null && inv.getProject().getName().toLowerCase().contains(s));
                })
                .map(inv -> mapper.toClientInvoiceViewDto(
                        inv,
                        invoiceItemRepository.findByInvoiceIdOrderBySortOrderAscIdAsc(inv.getId()),
                        paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(inv.getId())
                ))
                .toList();

        OrganizationSetting companySetting = organizationSettingRepository.findById(1L)
                .orElseGet(() -> {
                    OrganizationSetting fallback = new OrganizationSetting();
                    fallback.setCompanyName("Friendship");
                    fallback.setLegalName("Friendship IT Services & Consulting Pvt. Ltd.");
                    fallback.setSupportEmail("support@friendship.local");
                    return fallback;
                });

        List<ClientPaymentRecordDto> submittedPayments = allowedOrgIds.isEmpty()
                ? List.of()
                : paymentRepository.findByOrganizationIdInOrderByPaidAtDescIdDesc(List.copyOf(allowedOrgIds))
                        .stream()
                        .map(ClientPaymentRecordDto::fromEntity)
                        .toList();

        List<Project> clientProjects = allowedOrgIds.stream()
                .flatMap(oid -> projectRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(oid).stream())
                .filter(p -> p.getStatus() != ProjectStatus.CANCELLED)
                .toList();
        Map<Long, ProjectPaymentSummaryHelper.ProjectPaymentSummary> projectSummaries =
                projectPaymentSummaryHelper.summarizeByProjects(clientProjects);

        BigDecimal totalProjectBudget = BigDecimal.ZERO;
        BigDecimal totalProjectAdvancePaid = BigDecimal.ZERO;
        BigDecimal totalProjectPaid = BigDecimal.ZERO;
        BigDecimal totalProjectRemaining = BigDecimal.ZERO;
        List<ClientProjectPaymentBalanceDto> projectBalances = new java.util.ArrayList<>();
        for (Project project : clientProjects) {
            ProjectPaymentSummaryHelper.ProjectPaymentSummary ps = projectSummaries.getOrDefault(
                    project.getId(),
                    ProjectPaymentSummaryHelper.ProjectPaymentSummary.EMPTY
            );
            boolean hasBudget = project.getBudgetAmount() != null && project.getBudgetAmount().compareTo(BigDecimal.ZERO) > 0;
            boolean hasPayments = ps.paidAmount().compareTo(BigDecimal.ZERO) > 0
                    || ps.pendingVerificationAmount().compareTo(BigDecimal.ZERO) > 0;
            if (!hasBudget && !hasPayments) {
                continue;
            }
            String projCurrency = project.getCurrency() != null && !project.getCurrency().isBlank()
                    ? project.getCurrency()
                    : currency;
            if (visibleInvoices.isEmpty() && projectBalances.isEmpty()) {
                currency = projCurrency;
            }
            if (project.getBudgetAmount() != null) {
                totalProjectBudget = totalProjectBudget.add(project.getBudgetAmount());
            }
            totalProjectAdvancePaid = totalProjectAdvancePaid.add(ps.advancePaidAmount());
            totalProjectPaid = totalProjectPaid.add(ps.paidAmount());
            if (ps.remainingAmount() != null) {
                totalProjectRemaining = totalProjectRemaining.add(ps.remainingAmount());
            }
            projectBalances.add(new ClientProjectPaymentBalanceDto(
                    project.getId(),
                    project.getCode(),
                    project.getName(),
                    project.getOrganization() != null ? project.getOrganization().getName() : null,
                    project.getStatus().name(),
                    projCurrency,
                    project.getBudgetAmount(),
                    ps.advancePaidAmount(),
                    ps.invoicePaidAmount(),
                    ps.paidAmount(),
                    ps.remainingAmount(),
                    ps.pendingVerificationAmount(),
                    "/client/billing?tab=invoices&projectId=" + project.getId()
            ));
        }

        PagedResponse<ClientInvoiceViewDto> paged = toInMemoryPage(filtered, page, pageSize, Map.of());
        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("currency", currency);
        summary.put("totalInvoiced", totalInvoiced);
        summary.put("totalPaid", totalPaid);
        summary.put("outstandingBalance", outstandingBalance);
        summary.put("totalProjectBudget", totalProjectBudget.setScale(2, RoundingMode.HALF_UP));
        summary.put("totalProjectAdvancePaid", totalProjectAdvancePaid.setScale(2, RoundingMode.HALF_UP));
        summary.put("totalProjectPaid", totalProjectPaid.setScale(2, RoundingMode.HALF_UP));
        summary.put("totalProjectRemaining", totalProjectRemaining.setScale(2, RoundingMode.HALF_UP));
        summary.put("totalsSource", "Backend authoritative");

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("items", paged.items());
        response.put("page", paged.page());
        response.put("pageSize", paged.pageSize());
        response.put("totalItems", paged.totalItems());
        response.put("totalPages", paged.totalPages());
        response.put("paymentDetails", billingMapper.toCompanyPaymentDetailsDto(companySetting));
        response.put("payments", submittedPayments);
        response.put("projectBalances", projectBalances);
        response.put("summary", summary);
        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getClientInvoicePrintMetadata(Long id) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
        if (!allowedOrgIds.contains(invoice.getOrganization().getId())) {
            throw new ForbiddenException("Invoice does not belong to your authorized organization.");
        }
        if (invoice.getPaymentStatus() == PaymentStatus.DRAFT) {
            throw new ResourceNotFoundException("Invoice not found.");
        }
        return Map.of("fileName", invoice.getInvoiceNumber() + ".pdf");
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getClientQuotationPrintMetadata(Long id) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        Quotation quotation = quotationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        if (!allowedOrgIds.contains(quotation.getOrganization().getId())) {
            throw new ForbiddenException("Quotation does not belong to your authorized organization.");
        }
        if (!CLIENT_VISIBLE_QUOTATION_STATUSES.contains(quotation.getStatus())) {
            throw new ResourceNotFoundException("Quotation not found.");
        }
        return Map.of("fileName", quotation.getQuotationNumber() + "-v" + quotation.getVersion() + ".pdf");
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getClientContractPrintMetadata(Long id) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract not found."));
        if (!allowedOrgIds.contains(contract.getOrganization().getId())) {
            throw new ForbiddenException("Contract does not belong to your authorized organization.");
        }
        if (contract.getStatus() == ContractStatus.DRAFT) {
            throw new ResourceNotFoundException("Contract not found.");
        }
        String fileName = contract.getFileName() != null && !contract.getFileName().isBlank()
                ? contract.getFileName()
                : contract.getContractNumber() + ".pdf";
        return Map.of("fileName", fileName);
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientPaymentRecordDto> submitInvoicePayment(
            Long invoiceId,
            ClientPaymentSubmissionRequest request,
            String ipAddress
    ) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        Invoice invoice = invoiceRepository.findLockedById(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
        if (!allowedOrgIds.contains(invoice.getOrganization().getId())) {
            throw new ForbiddenException("Invoice does not belong to your authorized organization.");
        }
        if (invoice.getPaymentStatus() == PaymentStatus.DRAFT
                || invoice.getPaymentStatus() == PaymentStatus.VOID
                || invoice.getPaymentStatus() == PaymentStatus.CANCELLED) {
            throw new BusinessRuleException(
                    "INVALID_INVOICE_STATE",
                    "Payments cannot be submitted for DRAFT, VOID, or CANCELLED invoices."
            );
        }
        if (invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0
                || invoice.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessRuleException("INVOICE_ALREADY_PAID", "Invoice is already settled in full.");
        }

        BigDecimal paymentAmount = request.amount().setScale(2, RoundingMode.HALF_UP);
        if (paymentAmount.compareTo(invoice.getBalanceDue()) > 0) {
            throw new BusinessRuleException(
                    "OVERPAYMENT_REJECTED",
                    "Submitted payment amount (" + paymentAmount + ") exceeds remaining balance due ("
                            + invoice.getBalanceDue() + ")."
            );
        }

        return saveClientPaymentSubmission(invoice.getOrganization(), invoice, invoice.getProject(), paymentAmount, request, ipAddress);
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientPaymentRecordDto> submitDirectPayment(
            ClientPaymentSubmissionRequest request,
            String ipAddress
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        User currentUser = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated client user not found."));
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        BigDecimal paymentAmount = request.amount().setScale(2, RoundingMode.HALF_UP);
        Project targetProject = null;
        Organization targetOrganization;
        if (request.projectId() != null) {
            targetProject = projectRepository.findByIdAndDeletedAtIsNull(request.projectId())
                    .filter(p -> allowedOrgIds.contains(p.getOrganization().getId()))
                    .orElseThrow(() -> new ForbiddenException("Project does not belong to your authorized organization."));
            targetOrganization = targetProject.getOrganization();
        } else {
            targetOrganization = orgResolver.ensureOrganizationForClientUser(currentUser);
        }
        return saveClientPaymentSubmission(targetOrganization, null, targetProject, paymentAmount, request, ipAddress);
    }

    private CrmDetailResponse<ClientPaymentRecordDto> saveClientPaymentSubmission(
            Organization organization,
            Invoice invoice,
            Project project,
            BigDecimal paymentAmount,
            ClientPaymentSubmissionRequest request,
            String ipAddress
    ) {
        String submissionCode = CodeGenerator.nextPrefixedCode("SUB", paymentRepository.count() + 1L);
        while (paymentRepository.existsByReceiptNumberIgnoreCase(submissionCode)) {
            submissionCode = CodeGenerator.nextPrefixedCode("SUB", paymentRepository.count() + 1L);
        }

        String currency = invoice != null
                ? invoice.getCurrency()
                : organizationSettingRepository.findById(1L)
                        .map(OrganizationSetting::getDefaultCurrency)
                        .filter(c -> c != null && !c.isBlank())
                        .orElse("INR");

        String normalizedRef = request.referenceNumber().trim();
        String clientRefKey = organization.getId() + ":" + normalizedRef.toUpperCase(java.util.Locale.ROOT);
        paymentRepository.findByClientReferenceKey(clientRefKey).ifPresent(existing -> {
            if (!"FAILED".equalsIgnoreCase(existing.getStatus())
                    && !"REJECTED".equalsIgnoreCase(existing.getStatus())
                    && !"CANCELLED".equalsIgnoreCase(existing.getStatus())) {
                throw new BusinessRuleException(
                        "DUPLICATE_PAYMENT_REFERENCE",
                        "Payment reference " + normalizedRef + " has already been submitted or settled."
                );
            }
        });

        Payment payment = new Payment();
        payment.setReceiptNumber(submissionCode);
        payment.setReferenceNumber(normalizedRef);
        payment.setClientReferenceKey(clientRefKey);
        payment.setIdempotencyKey(PaymentGatewayContext.getIdempotencyKey());
        payment.setInvoice(invoice);
        payment.setProject(project != null ? project : (invoice != null ? invoice.getProject() : null));
        payment.setOrganization(organization);
        payment.setPaidAt(Instant.now());
        payment.setAmount(paymentAmount);
        payment.setCurrency(currency);
        payment.setMethodLabel(request.paymentMethodLabel().trim());
        payment.setStatus("PENDING_VERIFICATION");
        payment.setNotes(helper.trimToNull(request.notes()));
        Payment saved = paymentRepository.save(payment);

        helper.audit("CLIENT_PAYMENT_SUBMITTED", "PAYMENT", saved.getId(), ipAddress);

        String title = invoice != null
                ? "Client payment reference submitted: " + invoice.getInvoiceNumber()
                : (project != null
                        ? "Client payment reference submitted — " + project.getName()
                        : "Client direct payment reference submitted");
        String relatedPath = invoice != null ? "/admin/finance/invoices/" + invoice.getId() : "/admin/finance/invoices";

        notificationService.notifyRoles(
                Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN),
                PortalScope.ADMIN,
                title,
                organization.getName() + " submitted " + saved.getCurrency() + " "
                        + saved.getAmount() + " via " + saved.getMethodLabel() + " (Ref: "
                        + saved.getReferenceNumber() + ").",
                "BILLING",
                NotificationSeverity.INFO,
                invoice != null ? "INVOICE" : "PAYMENT",
                invoice != null ? invoice.getId() : saved.getId(),
                relatedPath,
                "Verify payment",
                SecurityUtils.requireCurrentUser().getId()
        );

        ClientPaymentRecordDto dto = ClientPaymentRecordDto.fromEntity(saved);
        return new CrmDetailResponse<>(dto, Map.of("canSubmitPayment", true));
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientApprovalDto> listApprovalsForClient(
            String search,
            String status,
            Integer page,
            Integer pageSize
    ) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        if (allowedOrgIds.isEmpty()) {
            return PagedResponse.of(Page.empty(), Map.of(), null, Map.of());
        }
        String needle = helper.trimToNull(search);
        String upperStatus = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";

        List<ClientApprovalDto> filtered = approvalRepository
                .findByOrganizationIdInOrderByCreatedAtDesc(List.copyOf(allowedOrgIds))
                .stream()
                .filter(a -> "ALL".equals(upperStatus) || a.getStatus().name().equals(upperStatus))
                .filter(a -> {
                    if (needle == null) return true;
                    String s = needle.toLowerCase();
                    return a.getReferenceCode().toLowerCase().contains(s)
                            || a.getTitle().toLowerCase().contains(s)
                            || a.getProject().getName().toLowerCase().contains(s)
                            || (a.getMilestone() != null && a.getMilestone().getTitle().toLowerCase().contains(s));
                })
                .map(a -> mapper.toClientApprovalDto(a, true))
                .toList();

        return toInMemoryPage(filtered, page, pageSize, Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientApprovalDto> listApprovalsForStaff(
            Long projectId,
            Long organizationId,
            String search,
            String status,
            Integer page,
            Integer pageSize
    ) {
        String needle = helper.trimToNull(search);
        String upperStatus = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";

        boolean scopedStaff = SecurityUtils.isProjectScopedStaffRole();
        Long currentUserId = scopedStaff ? SecurityUtils.requireCurrentUser().getId() : null;
        if (projectId != null && scopedStaff) {
            Project scopedProject = projectRepository.findByIdAndDeletedAtIsNull(projectId)
                    .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
            verifyStaffProjectAccess(scopedProject, currentUserId);
        }

        List<DeliverableApproval> base = projectId != null
                ? approvalRepository.findByProjectIdOrderByCreatedAtDesc(projectId)
                : (organizationId != null
                        ? approvalRepository.findByOrganizationIdInOrderByCreatedAtDesc(List.of(organizationId))
                        : approvalRepository.findAll().stream()
                                .sorted(Comparator.comparing(DeliverableApproval::getCreatedAt).reversed())
                                .toList());

        List<ClientApprovalDto> filtered = base.stream()
                .filter(a -> !scopedStaff || hasStaffProjectAccess(a.getProject(), currentUserId))
                .filter(a -> "ALL".equals(upperStatus) || a.getStatus().name().equals(upperStatus))
                .filter(a -> {
                    if (needle == null) return true;
                    String s = needle.toLowerCase();
                    return a.getReferenceCode().toLowerCase().contains(s)
                            || a.getTitle().toLowerCase().contains(s)
                            || a.getProject().getName().toLowerCase().contains(s);
                })
                .map(a -> mapper.toClientApprovalDto(a, false))
                .toList();

        return toInMemoryPage(filtered, page, pageSize, Map.of());
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientApprovalDto> createApprovalRequest(ApprovalCreateRequest request, String ipAddress) {
        Project project = projectRepository.findByIdAndDeletedAtIsNull(request.projectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        if (SecurityUtils.isProjectScopedStaffRole()) {
            verifyStaffProjectAccess(project, SecurityUtils.requireCurrentUser().getId());
        }
        Milestone milestone = null;
        if (request.milestoneId() != null) {
            milestone = milestoneRepository.findByIdAndProjectId(request.milestoneId(), project.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Milestone does not belong to this project."));
        }

        DeliverableApproval approval = new DeliverableApproval();
        approval.setReferenceCode(generateUniqueApprovalRef());
        approval.setProject(project);
        approval.setMilestone(milestone);
        approval.setOrganization(project.getOrganization());
        approval.setTitle(request.title().trim());
        approval.setCategory(helper.firstNonBlank(request.category(), "DELIVERABLE").toUpperCase());
        approval.setSummary(helper.trimToNull(request.summary()));
        approval.setDeliverablesText(mapper.writeDeliverables(request.deliverables()));
        approval.setStatus(ApprovalStatus.PENDING);
        approval.setDueDate(request.dueDate());

        DeliverableApproval saved = approvalRepository.save(approval);
        recordClientProjectActivity(project, "APPROVAL_REQUESTED",
                "Deliverable approval requested: " + saved.getTitle() + " (" + saved.getReferenceCode() + ")");
        helper.audit("DELIVERABLE_APPROVAL_CREATED", "DELIVERABLE_APPROVAL", saved.getId(), ipAddress);

        notificationService.notifyOrganizationClients(
                project.getOrganization().getId(),
                "Approval requested: " + saved.getTitle(),
                "Please review deliverable sign-off " + saved.getReferenceCode() + " for project " + project.getName() + ".",
                "APPROVAL",
                NotificationSeverity.INFO,
                "DELIVERABLE_APPROVAL",
                saved.getId(),
                "/client/approvals",
                "Review approval"
        );

        return new CrmDetailResponse<>(
                mapper.toClientApprovalDto(saved, false),
                Map.of("canApprove", false, "canRequestChanges", false)
        );
    }

    @Override
    @Transactional
    public ClientQuotationViewDto decideQuotation(Long id, String decision, String note, String ipAddress) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        Quotation quotation = quotationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
        if (!allowedOrgIds.contains(quotation.getOrganization().getId())) {
            throw new ForbiddenException("Quotation does not belong to your authorized organization.");
        }
        if (!CLIENT_VISIBLE_QUOTATION_STATUSES.contains(quotation.getStatus())) {
            throw new ResourceNotFoundException("Quotation not found.");
        }
        if (quotation.getStatus() != QuotationStatus.SENT) {
            throw new BusinessRuleException(
                    "QUOTATION_NOT_SENT",
                    "Only quotations with SENT status can be decided by the client."
            );
        }
        String normalized = decision != null ? decision.trim().toUpperCase() : "";
        QuotationStatus nextStatus;
        if ("ACCEPT".equals(normalized) || "ACCEPTED".equals(normalized)) {
            nextStatus = QuotationStatus.ACCEPTED;
        } else if ("REJECT".equals(normalized) || "REJECTED".equals(normalized)) {
            nextStatus = QuotationStatus.REJECTED;
        } else {
            throw new BusinessRuleException("INVALID_QUOTATION_DECISION", "Decision must be ACCEPTED or REJECTED.");
        }
        User actor = helper.getCurrentActorOrNull();
        quotation.setStatus(nextStatus);
        quotation.setVersion(quotation.getVersion() + 1);
        quotation.setClientDecidedAt(Instant.now());
        quotation.setClientDecidedBy(actor);
        String trimmedNote = helper.trimToNull(note);
        if (trimmedNote != null) {
            quotation.setClientDecisionComment(trimmedNote);
        }
        Quotation saved = quotationRepository.save(quotation);

        QuotationVersion versionEntry = new QuotationVersion();
        versionEntry.setQuotation(saved);
        versionEntry.setVersion(saved.getVersion());
        versionEntry.setStatus(saved.getStatus());
        versionEntry.setAction("CLIENT_" + nextStatus.name());
        versionEntry.setActor(actor);
        versionEntry.setActorName(actor != null ? actor.getFullName() : "Client");
        versionEntry.setNote(trimmedNote != null ? trimmedNote : ("Client marked quotation as " + nextStatus.name() + "."));
        versionEntry.setGrandTotal(saved.getGrandTotal());
        versionEntry.setCurrency(saved.getCurrency());
        versionEntry.setSnapshotJson("{\"quotationNumber\":\"" + saved.getQuotationNumber() + "\",\"status\":\"" + nextStatus.name() + "\"}");
        versionEntry.setCreatedAt(Instant.now());
        quotationVersionRepository.save(versionEntry);

        if (nextStatus == QuotationStatus.ACCEPTED && saved.getOpportunity() != null) {
            Opportunity opp = saved.getOpportunity();
            if (opp.getStage() != OpportunityStage.WON && opp.getStage() != OpportunityStage.LOST) {
                opp.setStage(OpportunityStage.WON);
                opportunityRepository.save(opp);
            }
        }
        helper.audit("CLIENT_QUOTATION_" + nextStatus.name(), "QUOTATION", saved.getId(), ipAddress);

        notificationService.notifyRoles(
                Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.SALES_MANAGER),
                PortalScope.ADMIN,
                "Quotation " + nextStatus.name().toLowerCase() + ": " + saved.getQuotationNumber(),
                saved.getOrganization().getName() + " marked quotation " + saved.getQuotationNumber() + " as " + nextStatus.name() + ".",
                "QUOTATION",
                nextStatus == QuotationStatus.ACCEPTED ? NotificationSeverity.SUCCESS : NotificationSeverity.WARNING,
                "QUOTATION",
                saved.getId(),
                "/admin/sales/quotations/" + saved.getId(),
                "View quotation",
                SecurityUtils.requireCurrentUser().getId()
        );
        return mapper.toClientQuotationViewDto(saved, saved.getItems());
    }

    @Override
    @Transactional
    public Map<String, Object> submitClientApprovalDecision(
            Long id,
            ApprovalDecisionRequest request,
            String ipAddress
    ) {
        DeliverableApproval approval = approvalRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Approval request not found."));
        orgResolver.verifyOrganizationAccess(approval.getOrganization().getId());

        if (approval.getStatus() != ApprovalStatus.PENDING) {
            throw new BusinessRuleException(
                    "APPROVAL_ALREADY_DECIDED",
                    "This deliverable approval has already been decided."
            );
        }
        if (request.decision() != ApprovalStatus.APPROVED && request.decision() != ApprovalStatus.CHANGES_REQUESTED) {
            throw new BusinessRuleException(
                    "INVALID_APPROVAL_DECISION",
                    "Decision must be APPROVED or CHANGES_REQUESTED."
            );
        }

        String comment = helper.trimToNull(request.comment());
        if (request.decision() == ApprovalStatus.CHANGES_REQUESTED && (comment == null || comment.length() < 5)) {
            throw new BusinessRuleException(
                    "COMMENT_REQUIRED_FOR_CHANGES",
                    "Provide at least 5 characters explaining the requested changes."
            );
        }

        User decider = userRepository.findByIdAndDeletedAtIsNull(SecurityUtils.requireCurrentUser().getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        approval.setStatus(request.decision());
        approval.setDecidedAt(Instant.now());
        approval.setDecidedBy(decider);
        approval.setClientComment(comment);

        DeliverableApproval saved = approvalRepository.save(approval);
        String actionLabel = request.decision() == ApprovalStatus.APPROVED ? "APPROVED" : "CHANGES_REQUESTED";
        recordClientProjectActivity(
                saved.getProject(),
                "APPROVAL_" + actionLabel,
                "Client decision (" + actionLabel + ") recorded on " + saved.getReferenceCode()
        );
        helper.audit("DELIVERABLE_APPROVAL_" + actionLabel, "DELIVERABLE_APPROVAL", saved.getId(), ipAddress);

        String notifyTitle = request.decision() == ApprovalStatus.APPROVED
                ? "Deliverable approved: " + saved.getReferenceCode()
                : "Changes requested on " + saved.getReferenceCode();
        String notifyMsg = saved.getProject().getName() + " — " + saved.getTitle()
                + (comment != null ? " | Comment: " + comment : "");
        NotificationSeverity severity = request.decision() == ApprovalStatus.APPROVED
                ? NotificationSeverity.SUCCESS
                : NotificationSeverity.WARNING;

        if (saved.getProject().getOwner() != null) {
            notificationService.notifyUser(
                    saved.getProject().getOwner(),
                    PortalScope.ADMIN,
                    notifyTitle,
                    notifyMsg,
                    "APPROVAL",
                    severity,
                    "PROJECT",
                    saved.getProject().getId(),
                    "/admin/projects/" + saved.getProject().getId(),
                    "Open project"
            );
        } else {
            notificationService.notifyRoles(
                    Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.PROJECT_MANAGER),
                    PortalScope.ADMIN,
                    notifyTitle,
                    notifyMsg,
                    "APPROVAL",
                    severity,
                    "PROJECT",
                    saved.getProject().getId(),
                    "/admin/projects/" + saved.getProject().getId(),
                    "Open project",
                    decider.getId()
            );
        }

        return Map.of(
                "item", mapper.toClientApprovalDto(saved, false),
                "serverConfirmed", true,
                "message", request.decision() == ApprovalStatus.APPROVED
                        ? "Deliverable approval recorded."
                        : "Change request feedback recorded."
        );
    }

    private ClientProjectSummaryDto toClientProjectSummary(
            Project project,
            ProjectPaymentSummaryHelper.ProjectPaymentSummary paymentSummary
    ) {
        List<Milestone> visibleMilestones = milestoneRepository.findByProjectIdAndVisibilityScopeOrderByDueDateAscIdAsc(
                project.getId(), VisibilityScope.CLIENT_VISIBLE);
        int completedCount = (int) visibleMilestones.stream()
                .filter(m -> m.getStatus() == MilestoneStatus.COMPLETED)
                .count();
        String currentMilestone = visibleMilestones.stream()
                .filter(m -> m.getStatus() != MilestoneStatus.COMPLETED)
                .map(Milestone::getTitle)
                .findFirst()
                .orElse(visibleMilestones.isEmpty() ? "" : visibleMilestones.get(visibleMilestones.size() - 1).getTitle());
        int deliverablesCount = documentRepository.findByProjectIdAndVisibilityScopeOrderByCreatedAtDesc(
                project.getId(), VisibilityScope.CLIENT_VISIBLE).size();

        return mapper.toClientProjectSummaryDto(
                project,
                currentMilestone,
                visibleMilestones.size(),
                completedCount,
                deliverablesCount,
                paymentSummary
        );
    }

    private ClientProfileDto toClientProfileDto(User user) {
        List<Organization> orgs = orgResolver.resolveOrganizationsForUser(user.getId());
        List<ClientOrgSummaryDto> orgDtos = orgs.stream().map(mapper::toClientOrgSummaryDto).toList();
        String primaryOrgName = orgs.isEmpty() ? "Unassigned Organization" : orgs.get(0).getName();
        String roleCode = user.getRoles().isEmpty()
                ? RoleCode.CLIENT.name()
                : user.getRoles().iterator().next().getCode().name();

        return new ClientProfileDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                primaryOrgName,
                roleCode,
                user.getStatus().name(),
                user.getPhone(),
                user.getJobTitle(),
                user.getTimezone(),
                orgDtos,
                readClientPreferences(user.getPreferencesJson()),
                Map.of("canEditProfile", true, "canEditPreferences", true)
        );
    }

    private Map<String, Boolean> readClientPreferences(String json) {
        Map<String, Boolean> stored = authMapper.readPreferences(json);
        Map<String, Boolean> merged = new LinkedHashMap<>();
        merged.put("notifyMilestoneUpdates", stored.getOrDefault("notifyMilestoneUpdates", true));
        merged.put("notifyDeliverableShared", stored.getOrDefault("notifyDeliverableShared", true));
        merged.put("notifyApprovalRequests", stored.getOrDefault("notifyApprovalRequests", true));
        merged.put("notifyBillingUpdates", stored.getOrDefault("notifyBillingUpdates", true));
        merged.put("notifySupportReplies", stored.getOrDefault("notifySupportReplies", true));
        return merged;
    }

    private void recordClientProjectActivity(Project project, String action, String summary) {
        User actor = helper.getCurrentActorOrNull();
        ProjectActivity activity = new ProjectActivity();
        activity.setProject(project);
        activity.setActor(actor);
        activity.setActorName(actor != null ? actor.getFullName() : "System");
        activity.setAction(action);
        activity.setSummary(summary);
        activity.setVisibilityScope(VisibilityScope.CLIENT_VISIBLE);
        projectActivityRepository.save(activity);
    }

    private void verifyStaffProjectAccess(Project project, Long userId) {
        if (!hasStaffProjectAccess(project, userId)) {
            throw new ForbiddenException("You do not have access to this project.");
        }
    }

    private boolean hasStaffProjectAccess(Project project, Long userId) {
        if (project == null || userId == null) {
            return false;
        }
        boolean isOwner = project.getOwner() != null && project.getOwner().getId().equals(userId);
        return isOwner || projectMemberRepository.existsByProjectIdAndUserId(project.getId(), userId);
    }

    private String generateUniqueApprovalRef() {
        String code = CodeGenerator.nextPrefixedCode("APR", approvalRepository.count() + 1L);
        while (approvalRepository.existsByReferenceCodeIgnoreCase(code)) {
            code = CodeGenerator.nextPrefixedCode("APR", approvalRepository.count() + 1L);
        }
        return code;
    }

    private <T> PagedResponse<T> toInMemoryPage(
            List<T> items,
            Integer page,
            Integer pageSize,
            Map<String, Object> filters
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "id", "asc", "id");
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), items.size());
        List<T> slice = start >= items.size() ? List.of() : items.subList(start, end);
        Page<T> springPage = new PageImpl<>(slice, pageable, items.size());
        return PagedResponse.of(springPage, Map.of(), null, filters);
    }
}
