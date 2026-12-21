package com.friendship.service.impl;

import com.friendship.config.AppProperties;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.TaskCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskReviewRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.TaskDto;
import com.friendship.dto.response.TaskDto.TaskAttachmentDto;
import com.friendship.entity.Milestone;
import com.friendship.entity.Project;
import com.friendship.entity.ProjectMember;
import com.friendship.entity.Task;
import com.friendship.entity.TaskActivity;
import com.friendship.entity.TaskAttachment;
import com.friendship.entity.TaskComment;
import com.friendship.entity.TaskReview;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.RoleCode;
import com.friendship.enums.TaskReviewDecision;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.DeliveryMapper;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskAttachmentRepository;
import com.friendship.repository.TaskCommentRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.TaskReviewRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.NotificationService;
import com.friendship.service.ProjectDeliveryService.DocumentDownload;
import com.friendship.service.TaskWorkspaceService;
import com.friendship.util.FileUploadSecurity;
import com.friendship.util.FileUploadSecurity.ValidatedUpload;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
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
public class TaskWorkspaceServiceImpl implements TaskWorkspaceService {

    private final TaskRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final TaskActivityRepository activityRepository;
    private final TaskReviewRepository reviewRepository;
    private final TaskAttachmentRepository attachmentRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final MilestoneRepository milestoneRepository;
    private final DeliveryMapper mapper;
    private final CrmLookupHelper helper;
    private final NotificationService notificationService;
    private final AppProperties appProperties;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<TaskDto> listTasks(
            String search,
            String status,
            String priority,
            String assignee,
            Long projectId,
            Boolean blockedOnly,
            Boolean overdueOnly,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "updatedAt", "desc", "updatedAt");
        Long managedByUserId = SecurityUtils.isProjectScopedStaffRole()
                ? SecurityUtils.requireCurrentUser().getId()
                : null;
        Specification<Task> spec = buildTaskSpecification(
                search, status, priority, assignee, null, projectId, blockedOnly, overdueOnly, managedByUserId
        );

        Map<String, Boolean> caps = buildStaffTaskCapabilities();
        Page<TaskDto> mapped = taskRepository.findAll(spec, pageable)
                .map(t -> mapper.toTaskDto(t, List.of(), List.of(), caps));

        List<Task> matchingAll = taskRepository.findAll(spec);
        long blockedCount = matchingAll.stream().filter(t -> t.getStatus() == TaskStatus.BLOCKED).count();
        LocalDate today = LocalDate.now();
        long overdueCount = matchingAll.stream()
                .filter(t -> t.getDueDate() != null && !t.getStatus().isCompleted() && t.getDueDate().isBefore(today))
                .count();

        Map<String, Object> capObj = Map.of(
                "canCreate", caps.get("canCreate"),
                "canEdit", caps.get("canEdit"),
                "canAssign", caps.get("canAssign"),
                "canChangeStatus", caps.get("canChangeStatus"),
                "canComment", caps.get("canComment")
        );

        return PagedResponse.of(
                mapped,
                capObj,
                Map.of("total", matchingAll.size(), "blockedCount", blockedCount, "overdueCount", overdueCount),
                Map.of("assignees", taskRepository.findDistinctAssigneeNames())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<TaskDto> listReviewQueue(Long projectId, Integer page, Integer pageSize) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "submittedAt", "desc", "updatedAt");
        Long managedByUserId = SecurityUtils.isProjectScopedStaffRole()
                ? SecurityUtils.requireCurrentUser().getId()
                : null;
        Specification<Task> base = buildTaskSpecification(
                null, null, null, null, null, projectId, null, null, managedByUserId
        );
        Specification<Task> reviewOnly = base.and((root, query, cb) ->
                root.get("status").in(TaskStatus.REVIEW, TaskStatus.IN_REVIEW));
        Map<String, Boolean> caps = buildStaffTaskCapabilities();
        Page<TaskDto> mapped = taskRepository.findAll(reviewOnly, pageable)
                .map(t -> mapper.toTaskDto(
                        t,
                        List.of(),
                        List.of(),
                        reviewRepository.findByTaskIdOrderByCreatedAtDescIdDesc(t.getId()),
                        attachmentRepository.findByTaskIdOrderByCreatedAtDescIdDesc(t.getId()),
                        caps
                ));
        return PagedResponse.of(mapped, Map.of("canReview", !SecurityUtils.hasRole(RoleCode.EMPLOYEE)),
                Map.of("reviewCount", mapped.getTotalElements()), Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<TaskDto> getTask(Long id) {
        Task task = findActiveTask(id);
        verifyStaffTaskAccess(task);
        return toTaskDetailResponse(task, buildStaffTaskCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> createTask(TaskCreateRequest request, String ipAddress) {
        Project project = resolveProject(request.projectId());
        if (project != null) {
            verifyStaffProjectAccess(project);
        }
        Milestone milestone = resolveMilestone(request.milestoneId(), project);
        TaskStatus status = request.status() != null ? request.status() : TaskStatus.TODO;
        PriorityLevel priority = request.priority() != null ? request.priority() : PriorityLevel.MEDIUM;

        if (status == TaskStatus.BLOCKED && helper.trimToNull(request.blockedReason()) == null) {
            throw new BusinessRuleException("BLOCKED_REASON_REQUIRED", "Provide a blocked reason when creating a BLOCKED task.");
        }

        Task task = new Task();
        task.setTitle(request.title().trim());
        task.setDescription(helper.trimToNull(request.description()));
        task.setStatus(status);
        task.setPriority(priority);
        task.setProject(project);
        task.setMilestone(milestone);
        task.setAssignee(helper.resolveOwner(request.assigneeId(), request.assigneeName(), false));
        task.setStartDate(request.startDate());
        task.setDueDate(request.dueDate());
        task.setCreatedBy(helper.getCurrentActorOrNull());
        task.setBlockedReason(status == TaskStatus.BLOCKED ? helper.trimToNull(request.blockedReason()) : null);

        Task saved = taskRepository.save(task);
        if (saved.getAssignee() != null && project != null
                && !projectMemberRepository.existsByProjectIdAndUserId(project.getId(), saved.getAssignee().getId())) {
            ProjectMember member = new ProjectMember();
            member.setProject(project);
            member.setUser(saved.getAssignee());
            member.setRoleLabel("Contributor");
            projectMemberRepository.save(member);
        }
        recordTaskActivity(
                saved,
                "CREATED",
                "Task created with status " + status.name() + " and priority " + priority.name() + ".",
                VisibilityScope.INTERNAL_ONLY
        );
        if (saved.getAssignee() != null) {
            notificationService.notifyUser(
                    saved.getAssignee(),
                    PortalScope.EMPLOYEE,
                    "New task assigned: " + saved.getTitle(),
                    "You were assigned task '" + saved.getTitle() + "' (" + saved.getPriority().name() + ").",
                    "TASK",
                    NotificationSeverity.INFO,
                    "TASK",
                    saved.getId(),
                    "/employee/tasks/" + saved.getId(),
                    "Open task"
            );
        }
        helper.audit("TASK_CREATED", "TASK", saved.getId(), ipAddress);
        return toTaskDetailResponse(saved, buildStaffTaskCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> patchTask(Long id, TaskPatchRequest request, String ipAddress) {
        Task task = findActiveTask(id);
        verifyStaffTaskAccess(task);
        applyTaskPatch(task, request, true, ipAddress);
        return toTaskDetailResponse(task, buildStaffTaskCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> reviewTask(Long id, TaskReviewRequest request, String ipAddress) {
        if (SecurityUtils.hasRole(RoleCode.EMPLOYEE)) {
            throw new ForbiddenException("Employees cannot review or approve tasks.");
        }
        Task task = findActiveTask(id);
        verifyStaffTaskAccess(task);

        TaskReviewDecision decision = request.decision();
        String feedback = helper.trimToNull(request.feedback());
        if (decision != TaskReviewDecision.APPROVED && feedback == null) {
            throw new BusinessRuleException("REVIEW_FEEDBACK_REQUIRED", "Provide feedback when rejecting or requesting changes.");
        }

        User reviewer = helper.getCurrentActorOrNull();
        TaskReview review = new TaskReview();
        review.setTask(task);
        review.setReviewer(reviewer);
        review.setSubmittedBy(task.getAssignee());
        review.setDecision(decision);
        review.setFeedback(feedback);
        reviewRepository.save(review);

        task.setReviewer(reviewer);
        task.setReviewedAt(Instant.now());
        task.setReviewFeedback(feedback);

        if (decision == TaskReviewDecision.APPROVED) {
            task.setStatus(TaskStatus.COMPLETED);
            task.setProgressPercent(100);
            task.setBlockedReason(null);
            recordTaskActivity(task, "TASK_APPROVED",
                    "Submission approved" + (feedback != null ? ": " + feedback : "."),
                    VisibilityScope.INTERNAL_ONLY);
            helper.audit("TASK_APPROVED", "TASK", task.getId(), ipAddress);
            if (task.getAssignee() != null) {
                notificationService.notifyUser(
                        task.getAssignee(),
                        PortalScope.EMPLOYEE,
                        "Task approved: " + task.getTitle(),
                        "Your submitted work was approved" + (feedback != null ? ": " + feedback : "."),
                        "TASK",
                        NotificationSeverity.SUCCESS,
                        "TASK",
                        task.getId(),
                        "/employee/tasks/" + task.getId(),
                        "View task"
                );
            }
        } else {
            task.setStatus(TaskStatus.REJECTED);
            task.setBlockedReason(null);
            recordTaskActivity(task, "TASK_REJECTED",
                    "Changes requested (" + decision.name() + "): " + feedback,
                    VisibilityScope.INTERNAL_ONLY);
            helper.audit("TASK_REJECTED", "TASK", task.getId(), ipAddress);
            if (task.getAssignee() != null) {
                notificationService.notifyUser(
                        task.getAssignee(),
                        PortalScope.EMPLOYEE,
                        "Revision needed: " + task.getTitle(),
                        "Reviewer feedback: " + feedback,
                        "TASK",
                        NotificationSeverity.WARNING,
                        "TASK",
                        task.getId(),
                        "/employee/tasks/" + task.getId(),
                        "Review feedback"
                );
            }
        }

        if (feedback != null) {
            TaskComment comment = new TaskComment();
            comment.setTask(task);
            comment.setAuthor(reviewer);
            comment.setAuthorName(reviewer != null ? reviewer.getFullName() : "Project Manager");
            comment.setAuthorRole(reviewer != null && !reviewer.getRoles().isEmpty()
                    ? reviewer.getRoles().iterator().next().getCode().name()
                    : "PROJECT_MANAGER");
            comment.setBody("[" + decision.name() + "] " + feedback);
            comment.setVisibility(VisibilityScope.INTERNAL_ONLY);
            commentRepository.save(comment);
        }

        Task saved = taskRepository.save(task);
        return toTaskDetailResponse(saved, buildStaffTaskCapabilities());
    }

    @Override
    @Transactional
    public TaskAttachmentDto uploadTaskAttachment(
            Long taskId,
            MultipartFile file,
            String attachmentType,
            boolean employeeScoped,
            String ipAddress
    ) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("EMPTY_FILE", "Attachment file cannot be empty.");
        }
        Task task = findActiveTask(taskId);
        if (employeeScoped) {
            Long userId = SecurityUtils.requireCurrentUser().getId();
            if (!SecurityUtils.isCompanyAdmin()
                    && (task.getAssignee() == null || !task.getAssignee().getId().equals(userId))) {
                throw new ForbiddenException("You can only upload attachments to tasks assigned to you.");
            }
        } else {
            verifyStaffTaskAccess(task);
        }

        ValidatedUpload validated = FileUploadSecurity.validateUpload(
                file, FileUploadSecurity.DOCUMENT_ALLOWED_EXTENSIONS, FileUploadSecurity.DEFAULT_MAX_BYTES);
        String safeFileName = validated.safeFileName();
        String storageKey = "tasks/" + UUID.randomUUID() + "-" + safeFileName;
        Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
        Path target = baseDir.resolve(storageKey).normalize();
        if (!target.startsWith(baseDir)) {
            throw new BusinessRuleException("INVALID_FILE_PATH", "Invalid attachment file path.");
        }
        try {
            Files.createDirectories(target.getParent());
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to persist task attachment.", ex);
        }

        TaskAttachment att = new TaskAttachment();
        att.setTask(task);
        att.setUploadedBy(helper.getCurrentActorOrNull());
        att.setFileName(safeFileName);
        att.setStorageKey(storageKey);
        att.setMimeType(validated.safeContentType());
        att.setFileSizeBytes(file.getSize());
        att.setAttachmentType(helper.firstNonBlank(attachmentType, "WORK_SUBMISSION").toUpperCase());
        TaskAttachment saved = attachmentRepository.save(att);

        recordTaskActivity(task, "ATTACHMENT_UPLOADED",
                "Uploaded attachment: " + safeFileName + " (" + saved.getAttachmentType() + ")",
                VisibilityScope.INTERNAL_ONLY);
        helper.audit("TASK_ATTACHMENT_UPLOADED", "TASK_ATTACHMENT", saved.getId(), ipAddress);

        return new TaskAttachmentDto(
                saved.getId(),
                saved.getFileName(),
                saved.getMimeType(),
                saved.getFileSizeBytes(),
                saved.getAttachmentType(),
                saved.getUploadedBy() != null ? saved.getUploadedBy().getFullName() : null,
                "/api/tasks/" + task.getId() + "/attachments/" + saved.getId() + "/download",
                saved.getCreatedAt()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public DocumentDownload downloadTaskAttachment(Long taskId, Long attachmentId) {
        Task task = findActiveTask(taskId);
        Long userId = SecurityUtils.requireCurrentUser().getId();
        boolean isAssignee = task.getAssignee() != null && task.getAssignee().getId().equals(userId);
        if (SecurityUtils.hasRole(RoleCode.EMPLOYEE)) {
            if (!isAssignee) {
                throw new ForbiddenException("You do not have access to this task attachment.");
            }
        } else {
            verifyStaffTaskAccess(task);
        }
        TaskAttachment att = attachmentRepository.findById(attachmentId)
                .filter(a -> a.getTask().getId().equals(taskId))
                .orElseThrow(() -> new ResourceNotFoundException("Task attachment not found."));
        Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
        Path resolved = baseDir.resolve(att.getStorageKey()).normalize();
        if (!resolved.startsWith(baseDir) || !Files.exists(resolved) || !Files.isRegularFile(resolved)) {
            throw new ResourceNotFoundException("Attachment file is unavailable.");
        }
        return new DocumentDownload(
                new PathResource(resolved),
                att.getFileName(),
                FileUploadSecurity.sanitizeDownloadMimeType(att.getMimeType(), att.getFileName())
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> addComment(Long id, TaskCommentRequest request, String ipAddress) {
        Task task = findActiveTask(id);
        verifyStaffTaskAccess(task);
        appendTaskComment(task, request, ipAddress);
        return toTaskDetailResponse(task, buildStaffTaskCapabilities());
    }

    public Task applyTaskPatch(Task task, TaskPatchRequest request, boolean allowFullEdit, String ipAddress) {
        TaskStatus previousStatus = task.getStatus();
        User previousAssignee = task.getAssignee();

        if (allowFullEdit) {
            if (request.title() != null && !request.title().isBlank()) {
                task.setTitle(request.title().trim());
            }
            if (request.description() != null) {
                task.setDescription(helper.trimToNull(request.description()));
            }
            if (request.priority() != null) {
                task.setPriority(request.priority());
            }
            if (request.projectId() != null) {
                task.setProject(resolveProject(request.projectId()));
            }
            if (request.milestoneId() != null) {
                task.setMilestone(resolveMilestone(request.milestoneId(), task.getProject()));
            }
            if (request.startDate() != null) {
                task.setStartDate(request.startDate());
            }
            if (request.dueDate() != null) {
                task.setDueDate(request.dueDate());
            }
            if (request.assigneeId() != null || request.assigneeName() != null) {
                task.setAssignee(helper.resolveOwner(request.assigneeId(), request.assigneeName(), false));
            }
        }

        if (request.progressPercent() != null) {
            task.setProgressPercent(Math.max(0, Math.min(100, request.progressPercent())));
        }

        if (request.status() != null) {
            if (!allowFullEdit) {
                validateEmployeeTransition(previousStatus, request.status());
            }
            if (request.status() == TaskStatus.BLOCKED) {
                String reason = helper.firstNonBlank(request.blockedReason(), task.getBlockedReason());
                if (reason == null) {
                    throw new BusinessRuleException("BLOCKED_REASON_REQUIRED", "Provide a blocked reason when marking a task as BLOCKED.");
                }
                task.setBlockedReason(reason);
            } else {
                task.setBlockedReason(null);
            }
            if (request.status().isReviewState() && previousStatus != request.status()) {
                task.setSubmittedAt(Instant.now());
            } else if (request.status().isCompleted() && previousStatus != request.status()) {
                task.setReviewedAt(Instant.now());
                task.setReviewer(helper.getCurrentActorOrNull());
                task.setProgressPercent(100);
            } else if (request.status() == TaskStatus.REJECTED && previousStatus != request.status()) {
                task.setReviewedAt(Instant.now());
                task.setReviewer(helper.getCurrentActorOrNull());
                if (helper.trimToNull(request.note()) != null) {
                    task.setReviewFeedback(request.note().trim());
                }
            }
            task.setStatus(request.status());
        } else if (request.blockedReason() != null && task.getStatus() == TaskStatus.BLOCKED) {
            task.setBlockedReason(helper.trimToNull(request.blockedReason()));
        }

        Task saved = taskRepository.save(task);
        if (saved.getAssignee() != null && saved.getProject() != null
                && !projectMemberRepository.existsByProjectIdAndUserId(saved.getProject().getId(), saved.getAssignee().getId())) {
            ProjectMember member = new ProjectMember();
            member.setProject(saved.getProject());
            member.setUser(saved.getAssignee());
            member.setRoleLabel("Contributor");
            projectMemberRepository.save(member);
        }

        if (request.status() != null && request.status() != previousStatus) {
            String summary = helper.firstNonBlank(
                    request.note(),
                    "Changed status from " + previousStatus.name() + " to " + request.status().name() + "."
            );
            recordTaskActivity(
                    saved,
                    request.status() == TaskStatus.BLOCKED ? "BLOCKED" : "STATUS_CHANGED",
                    summary,
                    VisibilityScope.CLIENT_VISIBLE
            );
            notifyTaskStatusNotifications(saved, previousStatus);
        } else if (allowFullEdit && (request.assigneeId() != null || request.assigneeName() != null)
                && !sameUser(previousAssignee, saved.getAssignee())) {
            String target = saved.getAssignee() != null ? saved.getAssignee().getFullName() : "Unassigned";
            recordTaskActivity(saved, "ASSIGNED", "Assigned task to " + target + ".", VisibilityScope.INTERNAL_ONLY);
            if (saved.getAssignee() != null) {
                notificationService.notifyUser(
                        saved.getAssignee(),
                        PortalScope.EMPLOYEE,
                        "Task reassigned: " + saved.getTitle(),
                        "Task '" + saved.getTitle() + "' has been assigned to you.",
                        "TASK",
                        NotificationSeverity.INFO,
                        "TASK",
                        saved.getId(),
                        "/employee/tasks/" + saved.getId(),
                        "Open task"
                );
            }
        } else if (allowFullEdit) {
            recordTaskActivity(saved, "UPDATED", "Task details updated.", VisibilityScope.INTERNAL_ONLY);
        } else if (request.progressPercent() != null) {
            recordTaskActivity(
                    saved,
                    "PROGRESS_UPDATED",
                    helper.firstNonBlank(request.note(), "Updated task progress to " + saved.getProgressPercent() + "%."),
                    VisibilityScope.INTERNAL_ONLY
            );
        }

        helper.audit("TASK_UPDATED", "TASK", saved.getId(), ipAddress);
        return saved;
    }

    private void notifyTaskStatusNotifications(Task saved, TaskStatus previousStatus) {
        User manager = saved.getProject() != null ? saved.getProject().getOwner() : saved.getCreatedBy();
        if (saved.getStatus().isReviewState()) {
            String actionLabel = previousStatus == TaskStatus.REJECTED ? "resubmitted" : "submitted";
            if (manager != null) {
                notificationService.notifyUser(
                        manager,
                        PortalScope.ADMIN,
                        "Task " + actionLabel + " for review: " + saved.getTitle(),
                        (saved.getAssignee() != null ? saved.getAssignee().getFullName() : "Employee")
                                + " " + actionLabel + " '" + saved.getTitle() + "' for review.",
                        "TASK",
                        NotificationSeverity.INFO,
                        "TASK",
                        saved.getId(),
                        "/admin/tasks/" + saved.getId(),
                        "Review task"
                );
            }
        } else if (saved.getStatus() == TaskStatus.BLOCKED) {
            String msg = (saved.getAssignee() != null ? saved.getAssignee().getFullName() : "Employee")
                    + " reported blocker on '" + saved.getTitle() + "': " + saved.getBlockedReason();
            if (manager != null) {
                notificationService.notifyUser(
                        manager,
                        PortalScope.ADMIN,
                        "Blocker reported: " + saved.getTitle(),
                        msg,
                        "TASK",
                        NotificationSeverity.WARNING,
                        "TASK",
                        saved.getId(),
                        "/admin/tasks/" + saved.getId(),
                        "Inspect blocker"
                );
            }
            notificationService.notifyRoles(
                    Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN),
                    PortalScope.ADMIN,
                    "Blocker reported: " + saved.getTitle(),
                    msg,
                    "TASK",
                    NotificationSeverity.WARNING,
                    "TASK",
                    saved.getId(),
                    "/admin/tasks/" + saved.getId(),
                    "Inspect blocker",
                    manager != null ? manager.getId() : null
            );
        } else if (saved.getStatus().isCompleted() && saved.getAssignee() != null) {
            notificationService.notifyUser(
                    saved.getAssignee(),
                    PortalScope.EMPLOYEE,
                    "Task completed: " + saved.getTitle(),
                    "Task '" + saved.getTitle() + "' was marked COMPLETED.",
                    "TASK",
                    NotificationSeverity.SUCCESS,
                    "TASK",
                    saved.getId(),
                    "/employee/tasks/" + saved.getId(),
                    "View task"
            );
        } else if (saved.getStatus() == TaskStatus.REJECTED && saved.getAssignee() != null) {
            notificationService.notifyUser(
                    saved.getAssignee(),
                    PortalScope.EMPLOYEE,
                    "Task requires revision: " + saved.getTitle(),
                    helper.firstNonBlank(saved.getReviewFeedback(), "Please review feedback and resubmit."),
                    "TASK",
                    NotificationSeverity.WARNING,
                    "TASK",
                    saved.getId(),
                    "/employee/tasks/" + saved.getId(),
                    "Review feedback"
            );
        }
    }

    public TaskComment appendTaskComment(Task task, TaskCommentRequest request, String ipAddress) {
        User actor = helper.getCurrentActorOrNull();
        String actorRole = actor != null && !actor.getRoles().isEmpty()
                ? actor.getRoles().iterator().next().getCode().name()
                : "STAFF";
        VisibilityScope visibility = request.visibility() != null ? request.visibility() : VisibilityScope.INTERNAL_ONLY;

        TaskComment comment = new TaskComment();
        comment.setTask(task);
        comment.setAuthor(actor);
        comment.setAuthorName(actor != null ? actor.getFullName() : "Staff Member");
        comment.setAuthorRole(actorRole);
        comment.setBody(request.body().trim());
        comment.setVisibility(visibility);
        TaskComment saved = commentRepository.save(comment);

        recordTaskActivity(
                task,
                visibility == VisibilityScope.CLIENT_VISIBLE ? "CLIENT_UPDATE_POSTED" : "INTERNAL_NOTE_ADDED",
                visibility == VisibilityScope.CLIENT_VISIBLE
                        ? "Posted a client-visible progress update."
                        : "Added an internal staff note.",
                visibility
        );
        helper.audit("TASK_COMMENT_ADDED", "TASK", task.getId(), ipAddress);
        return saved;
    }

    public CrmDetailResponse<TaskDto> toTaskDetailResponse(Task task, Map<String, Boolean> capabilities) {
        List<TaskComment> comments = commentRepository.findByTaskIdOrderByCreatedAtDescIdDesc(task.getId());
        List<TaskActivity> activities = activityRepository.findByTaskIdOrderByCreatedAtDescIdDesc(task.getId());
        List<TaskReview> reviews = reviewRepository.findByTaskIdOrderByCreatedAtDescIdDesc(task.getId());
        List<TaskAttachment> attachments = attachmentRepository.findByTaskIdOrderByCreatedAtDescIdDesc(task.getId());
        Map<String, Object> capObj = Map.of(
                "canCreate", capabilities.get("canCreate"),
                "canEdit", capabilities.get("canEdit"),
                "canAssign", capabilities.get("canAssign"),
                "canChangeStatus", capabilities.get("canChangeStatus"),
                "canComment", capabilities.get("canComment")
        );
        return new CrmDetailResponse<>(mapper.toTaskDto(task, comments, activities, reviews, attachments, capabilities), capObj);
    }

    public Specification<Task> buildTaskSpecification(
            String search,
            String status,
            String priority,
            String assignee,
            Long assigneeId,
            Long projectId,
            Boolean blockedOnly,
            Boolean overdueOnly
    ) {
        return buildTaskSpecification(search, status, priority, assignee, assigneeId, projectId, blockedOnly, overdueOnly, null);
    }

    public Specification<Task> buildTaskSpecification(
            String search,
            String status,
            String priority,
            String assignee,
            Long assigneeId,
            Long projectId,
            Boolean blockedOnly,
            Boolean overdueOnly,
            Long managedByUserId
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (managedByUserId != null) {
                Subquery<Long> memberSub = query.subquery(Long.class);
                Root<ProjectMember> pmRoot = memberSub.from(ProjectMember.class);
                memberSub.select(pmRoot.get("project").get("id"))
                        .where(cb.equal(pmRoot.get("user").get("id"), managedByUserId));
                predicates.add(cb.or(
                        cb.equal(root.get("project").get("owner").get("id"), managedByUserId),
                        root.get("project").get("id").in(memberSub),
                        cb.equal(root.get("assignee").get("id"), managedByUserId),
                        cb.equal(root.get("createdBy").get("id"), managedByUserId)
                ));
            }

            if (assigneeId != null) {
                predicates.add(cb.equal(root.get("assignee").get("id"), assigneeId));
            }
            if (projectId != null) {
                predicates.add(cb.equal(root.get("project").get("id"), projectId));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), TaskStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            if (priority != null && !priority.isBlank() && !"ALL".equalsIgnoreCase(priority)) {
                try {
                    predicates.add(cb.equal(root.get("priority"), PriorityLevel.valueOf(priority.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            if (assignee != null && !assignee.isBlank() && !"ALL".equalsIgnoreCase(assignee)) {
                predicates.add(cb.equal(cb.lower(root.get("assignee").get("fullName")), assignee.trim().toLowerCase()));
            }
            if (Boolean.TRUE.equals(blockedOnly)) {
                predicates.add(cb.equal(root.get("status"), TaskStatus.BLOCKED));
            }
            if (Boolean.TRUE.equals(overdueOnly)) {
                predicates.add(cb.isNotNull(root.get("dueDate")));
                predicates.add(cb.lessThan(root.get("dueDate"), LocalDate.now()));
                predicates.add(cb.not(root.get("status").in(TaskStatus.DONE, TaskStatus.COMPLETED)));
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private Task findActiveTask(Long id) {
        return taskRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
    }

    private Project resolveProject(Long projectId) {
        if (projectId == null) {
            return null;
        }
        return projectRepository.findByIdAndDeletedAtIsNull(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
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

    private void recordTaskActivity(Task task, String action, String summary, VisibilityScope visibility) {
        User actor = helper.getCurrentActorOrNull();
        TaskActivity activity = new TaskActivity();
        activity.setTask(task);
        activity.setActor(actor);
        activity.setActorName(actor != null ? actor.getFullName() : "System");
        activity.setAction(action);
        activity.setSummary(summary);
        activity.setVisibility(visibility);
        activityRepository.save(activity);
    }

    private Map<String, Boolean> buildStaffTaskCapabilities() {
        boolean canWrite = SecurityUtils.hasAuthority("tasks:write");
        return Map.of(
                "canCreate", canWrite,
                "canEdit", canWrite,
                "canAssign", canWrite,
                "canChangeStatus", canWrite,
                "canComment", canWrite
        );
    }

    private boolean sameUser(User a, User b) {
        if (a == null && b == null) return true;
        if (a == null || b == null) return false;
        return a.getId().equals(b.getId());
    }

    private void verifyStaffProjectAccess(Project project) {
        if (project == null || !SecurityUtils.isProjectScopedStaffRole()) {
            return;
        }
        Long currentUserId = SecurityUtils.requireCurrentUser().getId();
        boolean isOwner = project.getOwner() != null && project.getOwner().getId().equals(currentUserId);
        boolean isMember = projectMemberRepository.existsByProjectIdAndUserId(project.getId(), currentUserId);
        if (!isOwner && !isMember) {
            throw new ForbiddenException("You can only manage tasks within your assigned projects.");
        }
    }

    private void verifyStaffTaskAccess(Task task) {
        if (!SecurityUtils.isProjectScopedStaffRole()) {
            return;
        }
        Long currentUserId = SecurityUtils.requireCurrentUser().getId();
        if (task.getProject() != null) {
            verifyStaffProjectAccess(task.getProject());
            return;
        }
        boolean isAssignee = task.getAssignee() != null && task.getAssignee().getId().equals(currentUserId);
        boolean isCreator = task.getCreatedBy() != null && task.getCreatedBy().getId().equals(currentUserId);
        if (!isAssignee && !isCreator) {
            throw new ForbiddenException("You do not have access to this task.");
        }
    }

    private void validateEmployeeTransition(TaskStatus from, TaskStatus to) {
        if (to == null || from == to) {
            return;
        }
        if (to.isCompleted()) {
            throw new ForbiddenException("Employees cannot self-approve tasks; submit the task for review instead.");
        }
        if (to == TaskStatus.REJECTED) {
            throw new ForbiddenException("Only project managers or administrators can reject a task.");
        }
        if (from != null && from.isCompleted()) {
            throw new BusinessRuleException("INVALID_STATUS_TRANSITION", "Completed tasks cannot be modified by an employee.");
        }
        boolean valid = switch (from != null ? from : TaskStatus.TODO) {
            case TODO -> to == TaskStatus.IN_PROGRESS || to == TaskStatus.BLOCKED || to == TaskStatus.ON_HOLD;
            case IN_PROGRESS -> to.isReviewState() || to == TaskStatus.TESTING
                    || to == TaskStatus.BLOCKED || to == TaskStatus.ON_HOLD || to == TaskStatus.TODO;
            case BLOCKED, ON_HOLD -> to == TaskStatus.IN_PROGRESS || to == TaskStatus.BLOCKED
                    || to == TaskStatus.ON_HOLD || to == TaskStatus.TODO;
            case REJECTED -> to == TaskStatus.IN_PROGRESS || to.isReviewState()
                    || to == TaskStatus.BLOCKED || to == TaskStatus.ON_HOLD;
            case REVIEW, IN_REVIEW, TESTING -> to == TaskStatus.IN_PROGRESS
                    || to == TaskStatus.BLOCKED || to == TaskStatus.ON_HOLD;
            case DONE, COMPLETED -> false;
        };
        if (!valid) {
            throw new BusinessRuleException(
                    "INVALID_STATUS_TRANSITION",
                    "Cannot transition task from " + (from != null ? from.name() : "UNKNOWN") + " to " + to.name() + "."
            );
        }
    }

    @Override
    @Transactional
    public void deleteTask(Long id, String ipAddress) {
        Task task = findActiveTask(id);
        List<TaskAttachment> attachments = attachmentRepository.findByTaskIdOrderByCreatedAtDescIdDesc(id);
        Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
        for (TaskAttachment attachment : attachments) {
            String storageKey = attachment.getStorageKey();
            if (storageKey == null || storageKey.isBlank()) {
                continue;
            }
            Path resolved = baseDir.resolve(storageKey.trim()).normalize();
            if (resolved.startsWith(baseDir)) {
                try {
                    Files.deleteIfExists(resolved);
                } catch (IOException ignored) {
                    // Metadata deletion still proceeds if orphaned file cannot be removed
                }
            }
        }
        taskRepository.delete(task);
        taskRepository.flush();
        helper.audit("TASK_DELETED", "TASK", id, ipAddress);
    }
}
