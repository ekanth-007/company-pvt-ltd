package com.friendship.service.impl;

import com.friendship.config.AppProperties;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.DocumentUpsertRequest;
import com.friendship.dto.request.DocumentUpsertRequest.VisibilityPatchRequest;
import com.friendship.dto.request.MilestoneUpsertRequest;
import com.friendship.dto.request.ProjectUpsertRequest;
import com.friendship.dto.request.ProjectUpsertRequest.ProjectMemberInput;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.MilestoneDto;
import com.friendship.dto.response.ProjectActivityDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.VisibilityPartitionedResponse;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Milestone;
import com.friendship.entity.Organization;
import com.friendship.entity.Project;
import com.friendship.entity.ProjectActivity;
import com.friendship.entity.ProjectMember;
import com.friendship.entity.User;
import com.friendship.enums.MilestoneStatus;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.DuplicateResourceException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.DeliveryMapper;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.ProjectDeliveryService;
import com.friendship.util.CodeGenerator;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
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
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;
    private final DeliveryMapper mapper;
    private final CrmLookupHelper helper;
    private final AppProperties appProperties;
    private final ClientOrganizationResolver clientOrganizationResolver;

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
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<ProjectDto> result = projectRepository.findAll(spec, pageable)
                .map(p -> mapper.toProjectDto(p, projectMemberRepository.findByProjectIdOrderByIdAsc(p.getId()), true));

        boolean writable = SecurityUtils.hasAuthority("projects:write");
        return PagedResponse.of(
                result,
                Map.of("canCreate", writable, "canUpdate", writable, "canManageMilestones", writable),
                null,
                Map.of("clients", projectRepository.findDistinctClientNames())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<ProjectDto> getProject(Long id) {
        Project project = findActiveProject(id);
        List<ProjectMember> members = projectMemberRepository.findByProjectIdOrderByIdAsc(id);
        boolean writable = SecurityUtils.hasAuthority("projects:write");
        return new CrmDetailResponse<>(
                mapper.toProjectDto(project, members, true),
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
        recordActivity(saved, "PROJECT_CREATED", "Project initialized: " + saved.getName(), VisibilityScope.INTERNAL_ONLY);
        helper.audit("PROJECT_CREATED", "PROJECT", saved.getId(), ipAddress);

        return getProject(saved.getId());
    }

    @Override
    @Transactional
    public CrmDetailResponse<ProjectDto> updateProject(Long id, ProjectUpsertRequest request, String ipAddress) {
        Project project = findActiveProject(id);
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
        Project saved = projectRepository.save(project);
        if (request.memberUserIds() != null || request.members() != null) {
            syncProjectMembers(saved, request);
        }
        recordActivity(saved, "PROJECT_UPDATED", "Project details updated.", VisibilityScope.INTERNAL_ONLY);
        helper.audit("PROJECT_UPDATED", "PROJECT", saved.getId(), ipAddress);

        return getProject(saved.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public VisibilityPartitionedResponse<MilestoneDto> listProjectMilestones(Long projectId) {
        findActiveProject(projectId);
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
        findActiveProject(projectId);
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
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");
        Specification<DocumentRecord> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (projectId != null) {
                predicates.add(cb.equal(root.get("project").get("id"), projectId));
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

        List<Map<String, Object>> projectFilters = projectRepository.findAll().stream()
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
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("EMPTY_FILE", "Uploaded file cannot be empty.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.bin";
        String safeFileName = Path.of(originalName).getFileName().toString().replaceAll("[^A-Za-z0-9._-]", "_");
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
                file.getContentType(),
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
        doc.setVisibilityScope(request.visibilityScope());
        DocumentRecord saved = documentRepository.save(doc);
        helper.audit("DOCUMENT_VISIBILITY_UPDATED", "DOCUMENT", saved.getId(), ipAddress);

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
                throw new com.friendship.exception.ForbiddenException("Document is not visible to clients.");
            }
            Long docOrgId = doc.getOrganization() != null
                    ? doc.getOrganization().getId()
                    : (doc.getProject() != null ? doc.getProject().getOrganization().getId() : null);
            clientOrganizationResolver.verifyOrganizationAccess(docOrgId);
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
                helper.firstNonBlank(doc.getMimeType(), "application/octet-stream")
        );
    }

    @Override
    @Transactional
    public void deleteProject(Long id, String ipAddress) {
        Project project = findActiveProject(id);
        project.setDeletedAt(Instant.now());
        projectRepository.save(project);
        helper.audit("PROJECT_DELETED", "PROJECT", project.getId(), ipAddress);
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
