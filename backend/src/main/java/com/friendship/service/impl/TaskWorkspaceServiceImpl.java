package com.friendship.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.TaskCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.TaskDto;
import com.friendship.entity.Milestone;
import com.friendship.entity.Project;
import com.friendship.entity.Task;
import com.friendship.entity.TaskActivity;
import com.friendship.entity.TaskComment;
import com.friendship.entity.User;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.DeliveryMapper;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskCommentRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.TaskWorkspaceService;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TaskWorkspaceServiceImpl implements TaskWorkspaceService {

    private final TaskRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final TaskActivityRepository activityRepository;
    private final ProjectRepository projectRepository;
    private final MilestoneRepository milestoneRepository;
    private final DeliveryMapper mapper;
    private final CrmLookupHelper helper;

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
        Specification<Task> spec = buildTaskSpecification(
                search, status, priority, assignee, null, projectId, blockedOnly, overdueOnly
        );

        Map<String, Boolean> caps = buildStaffTaskCapabilities();
        Page<TaskDto> mapped = taskRepository.findAll(spec, pageable)
                .map(t -> mapper.toTaskDto(t, List.of(), List.of(), caps));

        List<Task> matchingAll = taskRepository.findAll(spec);
        long blockedCount = matchingAll.stream().filter(t -> t.getStatus() == TaskStatus.BLOCKED).count();
        LocalDate today = LocalDate.now();
        long overdueCount = matchingAll.stream()
                .filter(t -> t.getDueDate() != null && t.getStatus() != TaskStatus.DONE && t.getDueDate().isBefore(today))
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
    public CrmDetailResponse<TaskDto> getTask(Long id) {
        Task task = findActiveTask(id);
        return toTaskDetailResponse(task, buildStaffTaskCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> createTask(TaskCreateRequest request, String ipAddress) {
        Project project = resolveProject(request.projectId());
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
        task.setBlockedReason(status == TaskStatus.BLOCKED ? helper.trimToNull(request.blockedReason()) : null);

        Task saved = taskRepository.save(task);
        recordTaskActivity(
                saved,
                "CREATED",
                "Task created with status " + status.name() + " and priority " + priority.name() + ".",
                VisibilityScope.INTERNAL_ONLY
        );
        helper.audit("TASK_CREATED", "TASK", saved.getId(), ipAddress);
        return toTaskDetailResponse(saved, buildStaffTaskCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> patchTask(Long id, TaskPatchRequest request, String ipAddress) {
        Task task = findActiveTask(id);
        applyTaskPatch(task, request, true, ipAddress);
        return toTaskDetailResponse(task, buildStaffTaskCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> addComment(Long id, TaskCommentRequest request, String ipAddress) {
        Task task = findActiveTask(id);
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

        if (request.status() != null) {
            if (request.status() == TaskStatus.BLOCKED) {
                String reason = helper.firstNonBlank(request.blockedReason(), task.getBlockedReason());
                if (reason == null) {
                    throw new BusinessRuleException("BLOCKED_REASON_REQUIRED", "Provide a blocked reason when marking a task as BLOCKED.");
                }
                task.setBlockedReason(reason);
            } else {
                task.setBlockedReason(null);
            }
            task.setStatus(request.status());
        } else if (request.blockedReason() != null && task.getStatus() == TaskStatus.BLOCKED) {
            task.setBlockedReason(helper.trimToNull(request.blockedReason()));
        }

        Task saved = taskRepository.save(task);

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
        } else if (allowFullEdit && (request.assigneeId() != null || request.assigneeName() != null)
                && !sameUser(previousAssignee, saved.getAssignee())) {
            String target = saved.getAssignee() != null ? saved.getAssignee().getFullName() : "Unassigned";
            recordTaskActivity(saved, "ASSIGNED", "Assigned task to " + target + ".", VisibilityScope.INTERNAL_ONLY);
        } else if (allowFullEdit) {
            recordTaskActivity(saved, "UPDATED", "Task details updated.", VisibilityScope.INTERNAL_ONLY);
        }

        helper.audit("TASK_UPDATED", "TASK", saved.getId(), ipAddress);
        return saved;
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
        Map<String, Object> capObj = Map.of(
                "canCreate", capabilities.get("canCreate"),
                "canEdit", capabilities.get("canEdit"),
                "canAssign", capabilities.get("canAssign"),
                "canChangeStatus", capabilities.get("canChangeStatus"),
                "canComment", capabilities.get("canComment")
        );
        return new CrmDetailResponse<>(mapper.toTaskDto(task, comments, activities, capabilities), capObj);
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
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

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
                predicates.add(cb.notEqual(root.get("status"), TaskStatus.DONE));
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

    @Override
    @Transactional
    public void deleteTask(Long id, String ipAddress) {
        Task task = findActiveTask(id);
        task.setDeletedAt(Instant.now());
        taskRepository.save(task);
        helper.audit("TASK_DELETED", "TASK", task.getId(), ipAddress);
    }
}
