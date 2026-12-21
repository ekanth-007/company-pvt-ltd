package com.friendship.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.config.AppProperties;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectRequestCreateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectRequestDecisionRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectRequestDto;
import com.friendship.dto.response.DocumentDto;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Organization;
import com.friendship.entity.Project;
import com.friendship.entity.ProjectActivity;
import com.friendship.entity.ProjectMember;
import com.friendship.entity.ProjectRequest;
import com.friendship.entity.ProjectStatusHistory;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.enums.ProjectRequestStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.DeliveryMapper;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.ProjectRequestRepository;
import com.friendship.repository.ProjectStatusHistoryRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.NotificationService;
import com.friendship.service.ProjectRequestService;
import com.friendship.util.CodeGenerator;
import com.friendship.util.FileUploadSecurity;
import com.friendship.util.FileUploadSecurity.ValidatedUpload;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ProjectRequestServiceImpl implements ProjectRequestService {

    private static final TypeReference<List<String>> STRING_LIST_TYPE = new TypeReference<>() {};

    private final ProjectRequestRepository requestRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectStatusHistoryRepository statusHistoryRepository;
    private final ProjectActivityRepository projectActivityRepository;
    private final DocumentRecordRepository documentRepository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final ClientOrganizationResolver orgResolver;
    private final NotificationService notificationService;
    private final DeliveryMapper deliveryMapper;
    private final CrmLookupHelper helper;
    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ProjectRequestDto> listAdminRequests(
            String status,
            String search,
            Long organizationId,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");
        Specification<ProjectRequest> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (organizationId != null) {
                predicates.add(cb.equal(root.get("organization").get("id"), organizationId));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), ProjectRequestStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("requestCode")), pattern),
                        cb.like(cb.lower(root.get("organization").get("name")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<ProjectRequestDto> mapped = requestRepository.findAll(spec, pageable).map(r -> toDto(r, true));
        return PagedResponse.of(
                mapped,
                Map.of("canApprove", SecurityUtils.isCompanyAdmin(), "canReject", SecurityUtils.isCompanyAdmin()),
                Map.of("pendingCount", requestRepository.countByStatus(ProjectRequestStatus.PENDING)),
                Map.of()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public ProjectRequestDto getAdminRequest(Long id) {
        ProjectRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project request not found."));
        return toDto(req, true);
    }

    @Override
    @Transactional
    public ProjectRequestDto decideAdminRequest(Long id, ProjectRequestDecisionRequest request, String ipAddress) {
        ProjectRequest pr = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project request not found."));
        if (pr.getStatus() != ProjectRequestStatus.PENDING && pr.getStatus() != ProjectRequestStatus.UNDER_REVIEW) {
            throw new BusinessRuleException("REQUEST_ALREADY_DECIDED", "Project request has already been decided.");
        }
        if (request.decision() != ProjectRequestStatus.APPROVED && request.decision() != ProjectRequestStatus.REJECTED) {
            throw new BusinessRuleException("INVALID_DECISION", "Decision must be APPROVED or REJECTED.");
        }

        User reviewer = helper.getCurrentActorOrNull();
        pr.setReviewedBy(reviewer);
        pr.setReviewedAt(Instant.now());
        pr.setReviewNotes(helper.trimToNull(request.reviewNotes()));

        if (request.decision() == ProjectRequestStatus.REJECTED) {
            pr.setStatus(ProjectRequestStatus.REJECTED);
            ProjectRequest saved = requestRepository.save(pr);
            helper.audit("PROJECT_REQUEST_REJECTED", "PROJECT_REQUEST", saved.getId(), ipAddress);

            notificationService.notifyOrganizationClients(
                    saved.getOrganization().getId(),
                    "Project request update: " + saved.getTitle(),
                    "Project request " + saved.getRequestCode() + " was declined"
                            + (saved.getReviewNotes() != null ? ": " + saved.getReviewNotes() : "."),
                    "PROJECT_REQUEST",
                    NotificationSeverity.WARNING,
                    "PROJECT_REQUEST",
                    saved.getId(),
                    "/client/requests",
                    "View requests"
            );
            return toDto(saved, true);
        }

        // APPROVED -> create Project & assign Project Manager
        User owner = request.ownerId() != null
                ? userRepository.findByIdAndDeletedAtIsNull(request.ownerId())
                        .orElseThrow(() -> new ResourceNotFoundException("Assigned Project Manager not found."))
                : reviewer;

        Project project = new Project();
        project.setCode(generateUniqueProjectCode());
        project.setName(pr.getTitle());
        project.setOrganization(pr.getOrganization());
        project.setOwner(owner);
        project.setStatus(ProjectStatus.PLANNING);
        project.setStartDate(request.startDate() != null ? request.startDate() : LocalDate.now());
        project.setTargetEndDate(request.targetEndDate() != null ? request.targetEndDate() : pr.getExpectedDeadline());
        project.setBudgetAmount(request.budgetAmount() != null ? request.budgetAmount() : pr.getBudgetAmount());
        project.setCurrency(helper.firstNonBlank(request.currency(), helper.firstNonBlank(pr.getCurrency(), "INR")).toUpperCase());
        project.setRequirementsText(pr.getDescription());
        project.setSummary(helper.firstNonBlank(request.summary(), pr.getDescription()));
        project.setProjectRequest(pr);
        Project createdProject = projectRepository.save(project);

        if (owner != null) {
            ProjectMember pmMember = new ProjectMember();
            pmMember.setProject(createdProject);
            pmMember.setUser(owner);
            pmMember.setRoleLabel("Project Manager");
            projectMemberRepository.save(pmMember);
        }
        if (request.memberUserIds() != null) {
            for (Long uid : request.memberUserIds()) {
                if (uid != null && (owner == null || !owner.getId().equals(uid))) {
                    userRepository.findByIdAndDeletedAtIsNull(uid).ifPresent(memberUser -> {
                        ProjectMember m = new ProjectMember();
                        m.setProject(createdProject);
                        m.setUser(memberUser);
                        m.setRoleLabel("Contributor");
                        projectMemberRepository.save(m);
                    });
                }
            }
        }

        // Link any client reference docs uploaded for the request to the new project
        List<DocumentRecord> refDocs = documentRepository.findByProjectRequestIdOrderByCreatedAtDesc(pr.getId());
        for (DocumentRecord doc : refDocs) {
            if (doc.getProject() == null) {
                doc.setProject(createdProject);
                documentRepository.save(doc);
            }
        }

        ProjectStatusHistory history = new ProjectStatusHistory();
        history.setProject(createdProject);
        history.setFromStatus(null);
        history.setToStatus(ProjectStatus.PLANNING);
        history.setChangedBy(reviewer);
        history.setNote("Created from approved client request " + pr.getRequestCode());
        statusHistoryRepository.save(history);

        ProjectActivity act = new ProjectActivity();
        act.setProject(createdProject);
        act.setActor(reviewer);
        act.setActorName(reviewer != null ? reviewer.getFullName() : "System");
        act.setAction("PROJECT_APPROVED");
        act.setSummary("Client project request " + pr.getRequestCode() + " approved and project initialized.");
        act.setVisibilityScope(VisibilityScope.CLIENT_VISIBLE);
        projectActivityRepository.save(act);

        pr.setStatus(ProjectRequestStatus.APPROVED);
        pr.setCreatedProject(createdProject);
        ProjectRequest saved = requestRepository.save(pr);
        helper.audit("PROJECT_REQUEST_APPROVED", "PROJECT_REQUEST", saved.getId(), ipAddress);

        if (owner != null && (reviewer == null || !reviewer.getId().equals(owner.getId()))) {
            notificationService.notifyUser(
                    owner,
                    PortalScope.ADMIN,
                    "New project assigned: " + createdProject.getName(),
                    "You have been assigned to manage approved project " + createdProject.getCode() + ".",
                    "PROJECT",
                    NotificationSeverity.INFO,
                    "PROJECT",
                    createdProject.getId(),
                    "/admin/projects/" + createdProject.getId(),
                    "Open project"
            );
        }
        notificationService.notifyOrganizationClients(
                saved.getOrganization().getId(),
                "Project request approved: " + saved.getTitle(),
                "Your request " + saved.getRequestCode() + " is approved and tracked under project " + createdProject.getCode() + ".",
                "PROJECT_REQUEST",
                NotificationSeverity.SUCCESS,
                "PROJECT",
                createdProject.getId(),
                "/client/projects/" + createdProject.getId(),
                "Open project"
        );
        return toDto(saved, true);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ProjectRequestDto> listClientRequests(
            Long organizationId,
            String status,
            Integer page,
            Integer pageSize
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<Organization> orgs = orgResolver.resolveOrganizationsForUser(userId);
        if (organizationId != null) {
            orgResolver.verifyOrganizationAccess(organizationId);
        }
        Set<Long> allowedIds = orgs.stream().map(Organization::getId).collect(Collectors.toSet());
        List<Long> targetOrgIds = organizationId != null ? List.of(organizationId) : List.copyOf(allowedIds);
        if (targetOrgIds.isEmpty()) {
            return PagedResponse.of(new PageImpl<>(List.of()), Map.of("canCreate", true), Map.of(), Map.of());
        }
        String upper = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";
        List<ProjectRequest> all = requestRepository.findByOrganizationIdInOrderByCreatedAtDesc(
                targetOrgIds, PaginationUtils.toPageable(1, 200, "createdAt", "desc", "createdAt")).getContent();
        List<ProjectRequestDto> filtered = all.stream()
                .filter(r -> "ALL".equals(upper) || r.getStatus().name().equals(upper))
                .map(r -> toDto(r, false))
                .toList();
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), filtered.size());
        List<ProjectRequestDto> slice = start >= filtered.size() ? List.of() : filtered.subList(start, end);
        return PagedResponse.of(new PageImpl<>(slice, pageable, filtered.size()),
                Map.of("canCreate", true), Map.of(), Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public ProjectRequestDto getClientRequest(Long id) {
        ProjectRequest req = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project request not found."));
        orgResolver.verifyOrganizationAccess(req.getOrganization().getId());
        return toDto(req, false);
    }

    @Override
    @Transactional
    public ProjectRequestDto submitClientRequest(ProjectRequestCreateRequest request, String ipAddress) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<Organization> orgs = orgResolver.resolveOrganizationsForUser(userId);
        Organization targetOrg;
        if (request.organizationId() != null) {
            orgResolver.verifyOrganizationAccess(request.organizationId());
            targetOrg = organizationRepository.findByIdAndDeletedAtIsNull(request.organizationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Client organization not found."));
        } else if (!orgs.isEmpty()) {
            targetOrg = orgs.get(0);
        } else {
            throw new ResourceNotFoundException("No client organization is linked to this account.");
        }

        User clientUser = helper.getCurrentActorOrNull();
        ProjectRequest pr = new ProjectRequest();
        pr.setRequestCode(generateUniqueRequestCode());
        pr.setOrganization(targetOrg);
        pr.setRequestedBy(clientUser);
        pr.setTitle(request.title().trim());
        pr.setDescription(request.description().trim());
        pr.setRequiredServicesJson(writeServicesJson(request.requiredServices()));
        pr.setBudgetAmount(request.budgetAmount());
        pr.setCurrency(helper.firstNonBlank(request.currency(), "INR").toUpperCase());
        pr.setExpectedDeadline(request.expectedDeadline());
        pr.setStatus(ProjectRequestStatus.PENDING);

        ProjectRequest saved = requestRepository.save(pr);
        helper.audit("PROJECT_REQUEST_SUBMITTED", "PROJECT_REQUEST", saved.getId(), ipAddress);

        notificationService.notifyRoles(
                Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN),
                PortalScope.ADMIN,
                "New project request: " + saved.getTitle(),
                targetOrg.getName() + " submitted request " + saved.getRequestCode() + ".",
                "PROJECT_REQUEST",
                NotificationSeverity.INFO,
                "PROJECT_REQUEST",
                saved.getId(),
                "/admin/project-requests",
                "Review request",
                userId
        );
        if (clientUser != null) {
            notificationService.notifyUser(
                    clientUser,
                    PortalScope.CLIENT,
                    "Project request submitted: " + saved.getTitle(),
                    "Your project request " + saved.getRequestCode() + " has been received for review.",
                    "PROJECT_REQUEST",
                    NotificationSeverity.INFO,
                    "PROJECT_REQUEST",
                    saved.getId(),
                    "/client/requests",
                    "Track request"
            );
        }
        return toDto(saved, false);
    }

    @Override
    @Transactional
    public DocumentDto uploadClientRequestReferenceDocument(Long requestId, MultipartFile file, String title, String ipAddress) {
        ValidatedUpload validated = FileUploadSecurity.validateUpload(
                file, FileUploadSecurity.DOCUMENT_ALLOWED_EXTENSIONS, FileUploadSecurity.DEFAULT_MAX_BYTES);
        ProjectRequest pr = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Project request not found."));
        orgResolver.verifyOrganizationAccess(pr.getOrganization().getId());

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
            throw new IllegalStateException("Failed to persist uploaded reference document.", ex);
        }

        DocumentRecord doc = new DocumentRecord();
        doc.setOrganization(pr.getOrganization());
        doc.setProjectRequest(pr);
        doc.setUploadedBy(helper.getCurrentActorOrNull());
        doc.setTitle(helper.firstNonBlank(title, safeFileName));
        doc.setFileName(safeFileName);
        doc.setStorageKey(storageKey);
        doc.setCategory("REQUIREMENT");
        doc.setVersion("1.0");
        doc.setMimeType(validated.safeContentType());
        doc.setFileSizeBytes(file.getSize());
        doc.setVisibilityScope(VisibilityScope.CLIENT_VISIBLE);
        doc.setDescription("Client reference document for request " + pr.getRequestCode());
        DocumentRecord saved = documentRepository.save(doc);
        helper.audit("REQUEST_DOCUMENT_UPLOADED", "DOCUMENT", saved.getId(), ipAddress);
        return deliveryMapper.toDocumentDto(saved, false, false);
    }

    private ProjectRequestDto toDto(ProjectRequest r, boolean includeInternal) {
        List<DocumentDto> docs = documentRepository.findByProjectRequestIdOrderByCreatedAtDesc(r.getId()).stream()
                .map(d -> deliveryMapper.toDocumentDto(d, includeInternal, false))
                .toList();
        return new ProjectRequestDto(
                r.getId(),
                r.getRequestCode(),
                r.getOrganization().getId(),
                r.getOrganization().getName(),
                r.getRequestedBy() != null ? r.getRequestedBy().getId() : null,
                r.getRequestedBy() != null ? r.getRequestedBy().getFullName() : null,
                r.getTitle(),
                r.getDescription(),
                readServicesJson(r.getRequiredServicesJson()),
                r.getBudgetAmount(),
                r.getCurrency(),
                r.getExpectedDeadline(),
                r.getStatus().name(),
                r.getReviewNotes(),
                r.getReviewedBy() != null ? r.getReviewedBy().getId() : null,
                r.getReviewedBy() != null ? r.getReviewedBy().getFullName() : null,
                r.getReviewedAt(),
                r.getCreatedProject() != null ? r.getCreatedProject().getId() : null,
                r.getCreatedProject() != null ? r.getCreatedProject().getCode() : null,
                docs,
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }

    private String generateUniqueRequestCode() {
        long seq = requestRepository.count() + 1;
        String code = CodeGenerator.nextPrefixedCode("PRQ", seq);
        while (existsRequestCode(code)) {
            seq++;
            code = CodeGenerator.nextPrefixedCode("PRQ", seq);
        }
        return code;
    }

    private boolean existsRequestCode(String candidate) {
        return requestRepository.findAll().stream()
                .anyMatch(r -> candidate.equalsIgnoreCase(r.getRequestCode()));
    }

    private String generateUniqueProjectCode() {
        long seq = projectRepository.count() + 1;
        String code = CodeGenerator.nextPrefixedCode("PRJ", seq);
        while (projectRepository.existsByCodeIgnoreCase(code)) {
            seq++;
            code = CodeGenerator.nextPrefixedCode("PRJ", seq);
        }
        return code;
    }

    private String writeServicesJson(List<String> services) {
        if (services == null || services.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(services.stream().filter(s -> s != null && !s.isBlank()).map(String::trim).toList());
        } catch (Exception ignored) {
            return null;
        }
    }

    private List<String> readServicesJson(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, STRING_LIST_TYPE);
        } catch (Exception ignored) {
            return List.of();
        }
    }
}
