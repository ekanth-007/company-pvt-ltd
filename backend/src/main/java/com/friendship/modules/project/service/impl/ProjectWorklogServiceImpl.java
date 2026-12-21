package com.friendship.modules.project.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.enums.WorklogStatus;
import com.friendship.modules.project.dto.ProjectWorklogRequest;
import com.friendship.modules.project.dto.ProjectWorklogResponse;
import com.friendship.modules.project.dto.ProjectWorklogSummary;
import com.friendship.modules.project.dto.ProjectWorklogSummary.UserWorklogSummary;
import com.friendship.modules.project.entity.ProjectWorklog;
import com.friendship.modules.project.repository.ProjectWorklogRepository;
import com.friendship.modules.project.service.ProjectWorklogService;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProjectWorklogServiceImpl implements ProjectWorklogService {

    private final ProjectWorklogRepository worklogRepository;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public ProjectWorklogResponse createWorklog(ProjectWorklogRequest request, Long actorId) {
        var project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));

        var task = (request.taskId() != null)
                ? taskRepository.findById(request.taskId()).orElse(null)
                : null;

        var user = userRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        // Staff may only log time for themselves; managers/admins log via actorId too but the
        // service is always invoked with the authenticated actor, so a user cannot log for another.
        if (!user.getId().equals(actorId)) {
            throw new BusinessRuleException("FORBIDDEN_WORKLOG_USER", "You can only log work for yourself.");
        }

        var worklog = new ProjectWorklog();
        worklog.setProject(project);
        worklog.setTask(task);
        worklog.setUser(user);
        worklog.setWorkDate(request.workDate());
        worklog.setHours(request.hours());
        worklog.setDescription(request.description());
        worklog.setStatus(WorklogStatus.LOGGED);

        var saved = worklogRepository.saveAndFlush(worklog);
        return toResponse(saved);
    }

    @Override
    public ProjectWorklogResponse getWorklog(Long id, Long actorId) {
        var worklog = worklogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Worklog not found."));
        enforceVisibility(worklog, actorId, isManagerOrAdmin(actorId));
        return toResponse(worklog);
    }

    @Override
    public PagedResponse<ProjectWorklogResponse> listWorklogs(
            Long projectId,
            Long userId,
            LocalDate dateFrom,
            LocalDate dateTo,
            Integer page,
            Integer pageSize,
            Long actorId,
            boolean isManagerOrAdmin
    ) {
        if (dateFrom != null && dateTo != null && dateFrom.isAfter(dateTo)) {
            throw new BusinessRuleException("INVALID_DATE_RANGE", "dateFrom cannot be after dateTo.");
        }

        var pageable = PageRequest.of(Math.max(page - 1, 0), Math.max(pageSize, 1),
                Sort.by("workDate").descending().and(Sort.by("createdAt").descending()));

        Page<ProjectWorklog> springPage;
        if (projectId != null) {
            springPage = worklogRepository.findByProjectAndDateRange(
                    projectId, dateFrom, dateTo, pageable);
        } else if (userId != null && !isManagerOrAdmin) {
            // Non-managers see only their own worklogs.
            springPage = worklogRepository.findByUserId(actorId, pageable);
        } else if (userId != null) {
            springPage = worklogRepository.findByUserId(userId, pageable);
        } else if (!isManagerOrAdmin) {
            springPage = worklogRepository.findByUserId(actorId, pageable);
        } else {
            springPage = worklogRepository.findAll(pageable);
        }

        return PagedResponse.of(
                springPage.map(this::toResponse),
                Map.of("canApprove", isManagerOrAdmin, "canCreate", true)
        );
    }

    @Override
    public ProjectWorklogSummary getSummary(Long projectId, LocalDate dateFrom, LocalDate dateTo) {
        var project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));

        var from = dateFrom;
        var to = dateTo;

        var totalHours = worklogRepository.sumHoursByProjectAndDateRange(projectId, from, to);
        var entries = worklogRepository.findByProjectIdAndWorkDateBetween(projectId, from, to);

        var byUser = entries.stream()
                .collect(Collectors.groupingBy(
                        w -> w.getUser().getId(),
                        Collectors.collectingAndThen(
                                Collectors.toList(),
                                list -> {
                                    var first = list.get(0);
                                    var total = list.stream()
                                            .map(ProjectWorklog::getHours)
                                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                                    return new UserWorklogSummary(
                                            first.getUser().getId(),
                                            first.getUser().getFullName(),
                                            total,
                                            list.size()
                                    );
                                }
                        )
                ))
                .values()
                .stream()
                .sorted((a, b) -> b.totalHours().compareTo(a.totalHours()))
                .toList();

        return new ProjectWorklogSummary(
                project.getId(),
                project.getName(),
                from,
                to,
                totalHours != null ? totalHours : BigDecimal.ZERO,
                entries.size(),
                byUser
        );
    }

    @Override
    @Transactional
    public ProjectWorklogResponse approveWorklog(Long id, Long actorId) {
        if (!isManagerOrAdmin(actorId)) {
            throw new AccessDeniedException("Only project managers or admins can approve worklogs.");
        }
        var worklog = worklogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Worklog not found."));
        if (worklog.getUser().getId().equals(actorId)) {
            throw new BusinessRuleException("SELF_APPROVAL", "You cannot approve your own worklog.");
        }
        if (worklog.getStatus() == WorklogStatus.APPROVED) {
            throw new BusinessRuleException("ALREADY_APPROVED", "Worklog is already approved.");
        }
        worklog.setStatus(WorklogStatus.APPROVED);
        var saved = worklogRepository.saveAndFlush(worklog);
        return toResponse(saved);
    }

    @Override
    @Transactional
    public void deleteWorklog(Long id, Long actorId) {
        var worklog = worklogRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Worklog not found."));
        boolean isOwner = worklog.getUser().getId().equals(actorId);
        boolean isManager = isManagerOrAdmin(actorId);
        if (!isOwner && !isManager) {
            throw new AccessDeniedException("You can only delete your own worklogs.");
        }
        if (isOwner && worklog.getStatus() != WorklogStatus.LOGGED) {
            throw new BusinessRuleException("CANNOT_DELETE", "Only LOGGED worklogs can be deleted by the owner.");
        }
        worklogRepository.delete(worklog);
    }

    private boolean isManagerOrAdmin(Long actorId) {
        return SecurityUtils.hasAuthority("*")
                || SecurityUtils.hasAuthority("projects:write")
                || SecurityUtils.hasAuthority("admin:access");
    }

    private void enforceVisibility(ProjectWorklog worklog, Long actorId, boolean isManagerOrAdmin) {
        if (isManagerOrAdmin) {
            return;
        }
        if (!worklog.getUser().getId().equals(actorId)) {
            throw new AccessDeniedException("You can only view your own worklogs.");
        }
    }

    private ProjectWorklogResponse toResponse(ProjectWorklog w) {
        return new ProjectWorklogResponse(
                w.getId(),
                w.getProject() != null ? w.getProject().getId() : null,
                w.getProject() != null ? w.getProject().getName() : null,
                w.getTask() != null ? w.getTask().getId() : null,
                w.getTask() != null ? w.getTask().getTitle() : null,
                w.getUser() != null ? w.getUser().getId() : null,
                w.getUser() != null ? w.getUser().getFullName() : null,
                w.getWorkDate(),
                w.getHours(),
                w.getDescription(),
                w.getStatus() != null ? w.getStatus().name() : null,
                w.getCreatedAt(),
                w.getUpdatedAt()
        );
    }
}
