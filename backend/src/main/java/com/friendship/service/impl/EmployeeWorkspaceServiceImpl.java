package com.friendship.service.impl;

import com.friendship.config.AttendanceClockConfig.SwitchableClock;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.EmployeeRequests.AttendanceActionRequest;
import com.friendship.dto.request.EmployeeRequests.EmployeeProfileUpdateRequest;
import com.friendship.dto.request.EmployeeRequests.LeaveCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskSubmitRequest;
import com.friendship.dto.request.TeamMemberUpsertRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.EmployeeResponses.AttendanceItemDto;
import com.friendship.dto.response.EmployeeResponses.EmployeeAttendanceResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeDashboardResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeDashboardSummary;
import com.friendship.dto.response.EmployeeResponses.EmployeeLeaveResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeProfileDto;
import com.friendship.dto.response.EmployeeResponses.EmployeeProjectDetailResponse;
import com.friendship.dto.response.EmployeeResponses.LeaveItemDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.TaskDto;
import com.friendship.dto.response.TaskDto.TaskAttachmentDto;
import com.friendship.dto.response.TeamMemberDto;
import com.friendship.entity.AttendanceAuditLog;
import com.friendship.entity.AttendanceRecord;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.EmployeeLateLoginPermission;
import com.friendship.entity.EmployeeLoginAttempt;
import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.LeaveRequest;
import com.friendship.entity.OfficeAttendancePolicy;
import com.friendship.entity.Project;
import com.friendship.entity.Task;
import com.friendship.entity.TaskReview;
import com.friendship.entity.User;
import com.friendship.enums.AttendanceStatus;
import com.friendship.enums.AvailabilityStatus;
import com.friendship.enums.LeaveStatus;
import com.friendship.enums.LoginAttemptOutcome;
import com.friendship.enums.PortalScope;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.TaskReviewDecision;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.AuthMapper;
import com.friendship.mapper.DeliveryMapper;
import com.friendship.repository.AttendanceAuditLogRepository;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.EmployeeLateLoginPermissionRepository;
import com.friendship.repository.EmployeeLoginAttemptRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.MilestoneRepository;
import com.friendship.repository.OfficeAttendancePolicyRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.TaskReviewRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.EmployeeWorkspaceService;
import com.friendship.service.NotificationService;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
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
public class EmployeeWorkspaceServiceImpl implements EmployeeWorkspaceService {

    private static final Map<String, Boolean> EMPLOYEE_TASK_CAPS = Map.of(
            "canCreate", false,
            "canEdit", false,
            "canAssign", false,
            "canChangeStatus", true,
            "canComment", true
    );

    private final EmployeeProfileRepository employeeProfileRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final EmployeeLateLoginPermissionRepository latePermissionRepository;
    private final EmployeeLoginAttemptRepository loginAttemptRepository;
    private final AttendanceAuditLogRepository attendanceAuditLogRepository;
    private final OfficeAttendancePolicyRepository attendancePolicyRepository;
    private final SwitchableClock attendanceClock;
    private final LeaveRequestRepository leaveRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final MilestoneRepository milestoneRepository;
    private final TaskRepository taskRepository;
    private final TaskReviewRepository taskReviewRepository;
    private final DocumentRecordRepository documentRepository;
    private final UserRepository userRepository;
    private final TaskWorkspaceServiceImpl taskWorkspaceService;
    private final NotificationService notificationService;
    private final DeliveryMapper mapper;
    private final AuthMapper authMapper;
    private final CrmLookupHelper helper;
    private final EmployeeProfileSyncHelper employeeProfileSyncHelper;

    @Override
    @Transactional
    public PagedResponse<TeamMemberDto> listTeamMembers(
            String search,
            String department,
            String status,
            Integer page,
            Integer pageSize
    ) {
        employeeProfileSyncHelper.syncAllMissingInternalStaffProfiles();

        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "employeeCode", "asc", "employeeCode");
        Specification<EmployeeProfile> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("user").get("deletedAt")));

            String dept = helper.trimToNull(department);
            if (dept != null && !"ALL".equalsIgnoreCase(dept)) {
                predicates.add(cb.equal(cb.lower(root.get("department")), dept.toLowerCase()));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(
                            root.get("availabilityStatus"),
                            AvailabilityStatus.valueOf(status.trim().toUpperCase())
                    ));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("employeeCode")), pattern),
                        cb.like(cb.lower(root.get("designation")), pattern),
                        cb.like(cb.lower(root.get("department")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("location"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("skillsJson"), "")), pattern),
                        cb.like(cb.lower(root.get("user").get("fullName")), pattern),
                        cb.like(cb.lower(root.get("user").get("email")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<TeamMemberDto> result = employeeProfileRepository.findAll(spec, pageable)
                .map(ep -> mapper.toTeamMemberDto(ep, projectRepository.findAssignedToUser(ep.getUser().getId())));

        return PagedResponse.of(
                result,
                Map.of("canManageTeam", SecurityUtils.hasAuthority("users:write")),
                null,
                Map.of("departments", employeeProfileRepository.findDistinctDepartments())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<TeamMemberDto> getTeamMember(Long id) {
        EmployeeProfile profile = employeeProfileRepository.findById(id)
                .or(() -> employeeProfileRepository.findByUserId(id))
                .orElseThrow(() -> new ResourceNotFoundException("Team member not found."));
        return new CrmDetailResponse<>(
                mapper.toTeamMemberDto(profile, projectRepository.findAssignedToUser(profile.getUser().getId())),
                Map.of("canManageTeam", SecurityUtils.hasAuthority("users:write"))
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<TeamMemberDto> upsertTeamMember(TeamMemberUpsertRequest request, String ipAddress) {
        User user = userRepository.findByIdAndDeletedAtIsNull(request.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));

        EmployeeProfile profile = employeeProfileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    EmployeeProfile created = new EmployeeProfile();
                    created.setUser(user);
                    String requestedCode = helper.trimToNull(request.employeeCode());
                    created.setEmployeeCode(requestedCode != null
                            ? requestedCode.toUpperCase()
                            : employeeProfileSyncHelper.generateUniqueEmployeeCode(user.getId()));
                    return created;
                });

        if (helper.trimToNull(request.employeeCode()) != null) {
            profile.setEmployeeCode(request.employeeCode().trim().toUpperCase());
        }
        profile.setDesignation(request.designation().trim());
        profile.setDepartment(request.department().trim());
        profile.setLocation(helper.trimToNull(request.location()));
        profile.setWorkPhone(helper.trimToNull(request.workPhone()));
        profile.setAvailabilityStatus(request.availabilityStatus() != null
                ? request.availabilityStatus()
                : AvailabilityStatus.AVAILABLE);
        if (request.managerId() != null) {
            User manager = userRepository.findByIdAndDeletedAtIsNull(request.managerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Manager user not found."));
            profile.setManager(manager);
        }
        if (request.skills() != null) {
            profile.setSkillsJson(mapper.writeSkills(request.skills()));
        }
        profile.setBio(helper.trimToNull(request.bio()));

        EmployeeProfile saved = employeeProfileRepository.save(profile);
        helper.audit("TEAM_PROFILE_UPSERTED", "EMPLOYEE_PROFILE", saved.getId(), ipAddress);
        return getTeamMember(saved.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeDashboardResponse getDashboard() {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<Project> assignedProjects = projectRepository.findAssignedToUser(userId);
        long activeProjectsCount = projectRepository.countAssignedByStatus(userId, ProjectStatus.ACTIVE);

        List<Task> myTasks = taskRepository.findAll(
                taskWorkspaceService.buildTaskSpecification(null, null, null, null, userId, null, null, null)
        );
        List<Task> openTasks = myTasks.stream().filter(t -> !t.getStatus().isCompleted()).toList();
        LocalDate today = LocalDate.now();
        List<Task> overdueTasks = openTasks.stream()
                .filter(t -> t.getDueDate() != null && t.getDueDate().isBefore(today))
                .toList();
        List<Task> upcomingDue = openTasks.stream()
                .filter(t -> t.getDueDate() != null)
                .sorted(Comparator.comparing(Task::getDueDate))
                .limit(5)
                .toList();

        List<TaskDto> upcomingDtos = upcomingDue.stream()
                .map(t -> mapper.toTaskDto(t, List.of(), List.of(), EMPLOYEE_TASK_CAPS))
                .toList();
        List<TaskDto> activeDtos = openTasks.stream()
                .limit(5)
                .map(t -> mapper.toTaskDto(t, List.of(), List.of(), EMPLOYEE_TASK_CAPS))
                .toList();
        List<ProjectDto> projectDtos = assignedProjects.stream()
                .limit(5)
                .map(p -> mapper.toProjectDto(p, projectMemberRepository.findByProjectIdOrderByIdAsc(p.getId()), false))
                .toList();

        long unreadNotifications = notificationService.getMyUnreadCount(PortalScope.EMPLOYEE).unreadCount();

        return new EmployeeDashboardResponse(
                new EmployeeDashboardSummary(
                        activeProjectsCount,
                        openTasks.size(),
                        overdueTasks.size(),
                        upcomingDtos.size(),
                        unreadNotifications
                ),
                upcomingDtos,
                activeDtos,
                projectDtos
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ProjectDto> listMyProjects(String search, String status, Integer page, Integer pageSize) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        String needle = helper.trimToNull(search);
        String upperStatus = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";

        List<ProjectDto> filtered = projectRepository.findAssignedToUser(userId).stream()
                .filter(p -> "ALL".equals(upperStatus) || p.getStatus().name().equals(upperStatus))
                .filter(p -> {
                    if (needle == null) return true;
                    String q = needle.toLowerCase();
                    return p.getName().toLowerCase().contains(q)
                            || p.getCode().toLowerCase().contains(q)
                            || p.getOrganization().getName().toLowerCase().contains(q);
                })
                .map(p -> mapper.toProjectDto(p, projectMemberRepository.findByProjectIdOrderByIdAsc(p.getId()), false))
                .toList();

        return toInMemoryPage(filtered, page, pageSize, Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeProjectDetailResponse getMyProject(Long id) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        Project project = projectRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
        verifyProjectAssignment(project, userId);

        ProjectDto projectDto = mapper.toProjectDto(
                project,
                projectMemberRepository.findByProjectIdOrderByIdAsc(id),
                false
        );
        var milestones = milestoneRepository.findByProjectIdOrderByDueDateAscIdAsc(id).stream()
                .map(m -> mapper.toMilestoneDto(m, false))
                .toList();
        var tasks = taskRepository.findByProjectIdAndDeletedAtIsNullOrderByUpdatedAtDesc(id).stream()
                .filter(t -> t.getAssignee() != null && t.getAssignee().getId().equals(userId))
                .map(t -> mapper.toTaskDto(t, List.of(), List.of(), EMPLOYEE_TASK_CAPS))
                .toList();
        var docs = documentRepository.findByProjectIdOrderByCreatedAtDesc(id).stream()
                .map(d -> mapper.toDocumentDto(d, false, false))
                .toList();

        return new EmployeeProjectDetailResponse(projectDto, milestones, tasks, docs);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<TaskDto> listMyTasks(
            String search,
            String status,
            String priority,
            Boolean blockedOnly,
            Boolean overdueOnly,
            Integer page,
            Integer pageSize
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "updatedAt", "desc", "updatedAt");
        Specification<Task> spec = taskWorkspaceService.buildTaskSpecification(
                search, status, priority, null, userId, null, blockedOnly, overdueOnly
        );
        Page<TaskDto> mapped = taskRepository.findAll(spec, pageable)
                .map(t -> mapper.toTaskDto(t, List.of(), List.of(), EMPLOYEE_TASK_CAPS));
        return PagedResponse.of(mapped, Map.of("canChangeStatus", true, "canComment", true));
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<TaskDto> getMyTask(Long id) {
        Task task = requireAssignedTask(id);
        return taskWorkspaceService.toTaskDetailResponse(task, EMPLOYEE_TASK_CAPS);
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> updateMyTask(Long id, TaskPatchRequest request, String ipAddress) {
        Task task = requireAssignedTask(id);
        Task saved = taskWorkspaceService.applyTaskPatch(task, request, false, ipAddress);
        return taskWorkspaceService.toTaskDetailResponse(saved, EMPLOYEE_TASK_CAPS);
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> startMyTask(Long id, String ipAddress) {
        Task task = requireAssignedTask(id);
        TaskPatchRequest startReq = new TaskPatchRequest(
                null, null, TaskStatus.IN_PROGRESS, null, null, null, null, null, null, null, null,
                "Employee started task execution.", null
        );
        Task saved = taskWorkspaceService.applyTaskPatch(task, startReq, false, ipAddress);
        return taskWorkspaceService.toTaskDetailResponse(saved, EMPLOYEE_TASK_CAPS);
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> submitMyTask(Long id, TaskSubmitRequest request, String ipAddress) {
        Task task = requireAssignedTask(id);
        Integer pct = request != null && request.progressPercent() != null ? request.progressPercent() : 100;
        String summary = request != null ? helper.trimToNull(request.summary()) : null;
        String link = request != null ? helper.trimToNull(request.deliverableLink()) : null;

        String combinedNote = summary != null ? summary : "Work submitted for Project Manager review.";
        if (link != null) {
            combinedNote = combinedNote + " (Deliverable: " + link + ")";
        }

        TaskPatchRequest submitReq = new TaskPatchRequest(
                null, null, TaskStatus.REVIEW, null, null, null, null, null, null, null, null,
                combinedNote, pct
        );
        Task saved = taskWorkspaceService.applyTaskPatch(task, submitReq, false, ipAddress);

        User submitter = helper.getCurrentActorOrNull();
        TaskReview submissionLog = new TaskReview();
        submissionLog.setTask(saved);
        submissionLog.setSubmittedBy(submitter);
        submissionLog.setDecision(TaskReviewDecision.SUBMITTED);
        submissionLog.setFeedback(combinedNote);
        taskReviewRepository.save(submissionLog);

        if (summary != null || link != null) {
            taskWorkspaceService.appendTaskComment(saved,
                    new TaskCommentRequest("[SUBMISSION] " + combinedNote, VisibilityScope.INTERNAL_ONLY), ipAddress);
        }
        return taskWorkspaceService.toTaskDetailResponse(saved, EMPLOYEE_TASK_CAPS);
    }

    @Override
    @Transactional
    public TaskAttachmentDto uploadMyTaskAttachment(
            Long id,
            MultipartFile file,
            String attachmentType,
            String ipAddress
    ) {
        return taskWorkspaceService.uploadTaskAttachment(id, file, attachmentType, true, ipAddress);
    }

    @Override
    @Transactional
    public CrmDetailResponse<TaskDto> addMyTaskComment(Long id, TaskCommentRequest request, String ipAddress) {
        Task task = requireAssignedTask(id);
        // Employee portal comments default to INTERNAL_ONLY
        TaskCommentRequest scoped = new TaskCommentRequest(
                request.body(),
                request.visibility() != null ? request.visibility() : VisibilityScope.INTERNAL_ONLY
        );
        taskWorkspaceService.appendTaskComment(task, scoped, ipAddress);
        return taskWorkspaceService.toTaskDetailResponse(task, EMPLOYEE_TASK_CAPS);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<DocumentDto> listMyDocuments(
            String search,
            String category,
            Long projectId,
            Integer page,
            Integer pageSize
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        Set<Long> assignedProjectIds = projectRepository.findAssignedToUser(userId).stream()
                .map(Project::getId)
                .collect(java.util.stream.Collectors.toSet());

        String needle = helper.trimToNull(search);
        String cat = category != null && !category.isBlank() ? category.trim().toUpperCase() : "ALL";

        List<DocumentDto> docs = documentRepository.findAll().stream()
                .filter(d -> d.getProject() != null && assignedProjectIds.contains(d.getProject().getId()))
                .filter(d -> projectId == null || d.getProject().getId().equals(projectId))
                .filter(d -> "ALL".equals(cat) || d.getCategory().equalsIgnoreCase(cat))
                .filter(d -> {
                    if (needle == null) return true;
                    String q = needle.toLowerCase();
                    return d.getTitle().toLowerCase().contains(q)
                            || d.getFileName().toLowerCase().contains(q)
                            || (d.getDescription() != null && d.getDescription().toLowerCase().contains(q));
                })
                .sorted(Comparator.comparing(DocumentRecord::getCreatedAt).reversed())
                .map(d -> mapper.toDocumentDto(d, false, false))
                .toList();

        List<Map<String, Object>> projectFilters = projectRepository.findAssignedToUser(userId).stream()
                .map(p -> Map.<String, Object>of("id", p.getId(), "name", p.getName(), "code", p.getCode()))
                .toList();

        return toInMemoryPage(docs, page, pageSize, Map.of("projects", projectFilters));
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeAttendanceResponse getAttendance() {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        OfficeAttendancePolicy policy = attendancePolicyRepository.findById(1L)
                .orElseGet(OfficeAttendancePolicy::new);
        ZoneId zoneId = resolveAttendanceZone(policy.getTimezone());
        Instant now = attendanceClock.instant();
        LocalDate today = ZonedDateTime.ofInstant(now, zoneId).toLocalDate();

        List<AttendanceRecord> records = attendanceRepository.findTop30ByUserIdOrderByWorkDateDesc(userId);
        AttendanceRecord todayRec = attendanceRepository.findByUserIdAndWorkDate(userId, today).orElse(null);

        boolean canCheckIn = todayRec == null;
        boolean canCheckOut = todayRec != null && todayRec.getCheckInAt() != null && todayRec.getCheckOutAt() == null;

        String currentStatus = todayRec == null
                ? "NOT_CHECKED_IN"
                : (todayRec.getCheckOutAt() != null ? "CHECKED_OUT" : "CHECKED_IN");

        List<AttendanceItemDto> items = records.stream()
                .map(this::toAttendanceItemDto)
                .toList();

        YearMonth currentMonth = YearMonth.from(today);
        List<AttendanceRecord> monthRecords = attendanceRepository.findByUserIdAndWorkDateBetweenOrderByWorkDateDesc(
                userId, currentMonth.atDay(1), currentMonth.atEndOfMonth());
        long presentDays = monthRecords.stream().filter(r -> r.getStatus() == AttendanceStatus.PRESENT).count();
        long lateDays = monthRecords.stream().filter(r -> r.getStatus() == AttendanceStatus.LATE).count();
        long totalMinutes = monthRecords.stream()
                .map(this::resolveWorkingMinutes)
                .filter(m -> m != null && m > 0)
                .mapToLong(Long::longValue)
                .sum();

        EmployeeLateLoginPermission todayPerm = latePermissionRepository
                .findTopByEmployeeIdAndAttendanceDateOrderByIdDesc(userId, today)
                .orElse(null);

        List<EmployeeLoginAttempt> deniedAttempts = loginAttemptRepository
                .findTop30ByUserIdAndOutcomeOrderByAttemptedAtDesc(userId, LoginAttemptOutcome.DENIED_LATE_LOGIN);
        List<Map<String, Object>> deniedAttemptList = deniedAttempts.stream()
                .map(a -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("id", a.getId());
                    m.put("attemptedAt", a.getAttemptedAt());
                    m.put("attendanceDate", a.getAttendanceDate());
                    m.put("rejectionReason", a.getRejectionReason());
                    m.put("ipAddress", a.getIpAddress());
                    m.put("deviceInfo", a.getDeviceInfo());
                    return m;
                })
                .toList();

        Map<LocalDate, AttendanceRecord> monthMap = new LinkedHashMap<>();
        for (AttendanceRecord rec : monthRecords) {
            monthMap.putIfAbsent(rec.getWorkDate(), rec);
        }
        List<Map<String, Object>> calendarDays = new ArrayList<>();
        for (int day = 1; day <= currentMonth.lengthOfMonth(); day++) {
            LocalDate d = currentMonth.atDay(day);
            AttendanceRecord r = monthMap.get(d);
            Map<String, Object> dayEntry = new LinkedHashMap<>();
            dayEntry.put("date", d.toString());
            dayEntry.put("dayOfMonth", day);
            dayEntry.put("dayOfWeek", d.getDayOfWeek().name());
            dayEntry.put("status", r != null ? r.getStatus().name() : (d.isAfter(today) ? "UPCOMING" : "NONE"));
            calendarDays.add(dayEntry);
        }

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("currentStatus", currentStatus);
        summary.put("workDate", today.toString());
        summary.put("todayRecord", todayRec != null ? toAttendanceItemDto(todayRec) : null);

        Map<String, Object> lateApprovalMap = new LinkedHashMap<>();
        if (todayPerm != null) {
            lateApprovalMap.put("id", todayPerm.getId());
            lateApprovalMap.put("status", todayPerm.getApprovalStatus().name());
            lateApprovalMap.put("reason", todayPerm.getApprovalReason());
            lateApprovalMap.put("approvedAt", todayPerm.getApprovedAt());
            lateApprovalMap.put("expiresAt", todayPerm.getExpiresAt());
            lateApprovalMap.put("revokedReason", todayPerm.getRevokedReason());
        } else {
            lateApprovalMap.put("status", "NONE");
        }
        summary.put("lateApproval", lateApprovalMap);

        Map<String, Object> monthlySummary = new LinkedHashMap<>();
        monthlySummary.put("month", currentMonth.toString());
        monthlySummary.put("presentDays", presentDays);
        monthlySummary.put("lateDays", lateDays);
        monthlySummary.put("totalDaysWorked", presentDays + lateDays);
        monthlySummary.put("totalWorkingMinutes", totalMinutes);
        monthlySummary.put("totalWorkingLabel", formatDurationLabel(totalMinutes, false));
        monthlySummary.put("deniedAttemptsCount", deniedAttemptList.size());
        summary.put("monthlySummary", monthlySummary);
        summary.put("calendarDays", calendarDays);
        summary.put("deniedAttempts", deniedAttemptList);

        Map<String, Object> policyMap = new LinkedHashMap<>();
        policyMap.put("officeStartTime", policy.getOfficeStartTime());
        policyMap.put("strictCutoffTime", policy.getStrictCutoffTime());
        policyMap.put("officeEndTime", policy.getOfficeEndTime());
        policyMap.put("timezone", zoneId.getId());
        summary.put("policy", policyMap);

        return new EmployeeAttendanceResponse(
                true,
                "Office hours: 10:00 AM - 05:00 PM (" + zoneId.getId() + "). Strict login cutoff at 10:00 AM.",
                items,
                summary,
                Map.of("policyConfirmed", true, "canCheckIn", canCheckIn, "canCheckOut", canCheckOut)
        );
    }

    @Override
    @Transactional
    public EmployeeAttendanceResponse recordAttendance(AttendanceActionRequest request, String ipAddress) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        String action = request.action().trim().toUpperCase();

        OfficeAttendancePolicy policy = attendancePolicyRepository.findById(1L)
                .orElseGet(OfficeAttendancePolicy::new);
        ZoneId zoneId = resolveAttendanceZone(policy.getTimezone());
        Instant now = attendanceClock.instant();
        ZonedDateTime nowZoned = ZonedDateTime.ofInstant(now, zoneId);
        LocalDate today = nowZoned.toLocalDate();

        AttendanceRecord record = attendanceRepository.findByUserIdAndWorkDate(userId, today).orElse(null);
        if ("CHECK_IN".equals(action)) {
            if (record != null) {
                // Idempotent when already checked in via automatic login attendance — preserve original check-in & status.
                return getAttendance();
            }
            LocalTime currentTime = nowZoned.toLocalTime();
            boolean isLate = !currentTime.isBefore(policy.getLateStartsLocalTime());
            AttendanceRecord created = new AttendanceRecord();
            created.setUser(user);
            created.setWorkDate(today);
            created.setCheckInAt(now);
            created.setStatus(isLate ? AttendanceStatus.LATE : AttendanceStatus.PRESENT);
            created.setCheckInIp(ipAddress);
            AttendanceRecord saved = attendanceRepository.save(created);
            helper.audit("ATTENDANCE_CHECK_IN", "ATTENDANCE", saved.getId(), ipAddress);
            recordAttendanceAudit(user, user, saved.getId(), null, "MANUAL_CHECK_IN",
                    "{\"workDate\":\"" + today + "\"}", ipAddress, now);
        } else if ("CHECK_OUT".equals(action)) {
            if (record == null || record.getCheckInAt() == null) {
                throw new BusinessRuleException("NOT_CHECKED_IN", "Please check in before checking out.");
            }
            if (record.getCheckOutAt() != null) {
                throw new BusinessRuleException("ALREADY_CHECKED_OUT", "You have already checked out today.");
            }
            record.setCheckOutAt(now);
            long mins = Math.max(0L, Duration.between(record.getCheckInAt(), now).toMinutes());
            record.setWorkingMinutes(mins);
            AttendanceRecord saved = attendanceRepository.save(record);
            helper.audit("ATTENDANCE_CHECK_OUT", "ATTENDANCE", saved.getId(), ipAddress);
            recordAttendanceAudit(user, user, saved.getId(), null, "CHECK_OUT",
                    "{\"workingMinutes\":" + mins + "}", ipAddress, now);
        } else {
            throw new BusinessRuleException("INVALID_ATTENDANCE_ACTION", "Action must be CHECK_IN or CHECK_OUT.");
        }

        return getAttendance();
    }

    private AttendanceItemDto toAttendanceItemDto(AttendanceRecord r) {
        Long mins = resolveWorkingMinutes(r);
        boolean open = r.getCheckInAt() != null && r.getCheckOutAt() == null;
        return new AttendanceItemDto(
                r.getId(),
                r.getWorkDate(),
                r.getCheckInAt(),
                r.getCheckOutAt(),
                r.getStatus().name(),
                mins,
                formatDurationLabel(mins, open)
        );
    }

    private Long resolveWorkingMinutes(AttendanceRecord r) {
        if (r.getWorkingMinutes() != null) {
            return r.getWorkingMinutes();
        }
        if (r.getCheckInAt() != null && r.getCheckOutAt() != null) {
            return Math.max(0L, Duration.between(r.getCheckInAt(), r.getCheckOutAt()).toMinutes());
        }
        return null;
    }

    private String formatDurationLabel(Long minutes, boolean open) {
        if (minutes == null) {
            return open ? "In Progress" : "—";
        }
        return (minutes / 60) + "h " + (minutes % 60) + "m";
    }

    private ZoneId resolveAttendanceZone(String tz) {
        try {
            return (tz != null && !tz.isBlank()) ? ZoneId.of(tz.trim()) : ZoneId.of("Asia/Kolkata");
        } catch (Exception ex) {
            return ZoneId.of("Asia/Kolkata");
        }
    }

    private void recordAttendanceAudit(
            User employee, User actor, Long attendanceId, Long permissionId,
            String action, String detailsJson, String ipAddress, Instant when
    ) {
        AttendanceAuditLog logEntry = new AttendanceAuditLog();
        logEntry.setEmployee(employee);
        logEntry.setActorUser(actor);
        logEntry.setAttendanceId(attendanceId);
        logEntry.setPermissionId(permissionId);
        logEntry.setAction(action);
        logEntry.setDetailsJson(detailsJson);
        logEntry.setIpAddress(ipAddress);
        logEntry.setCreatedAt(when);
        attendanceAuditLogRepository.save(logEntry);
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeLeaveResponse getLeaveRequests() {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<LeaveItemDto> items = leaveRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(l -> new LeaveItemDto(
                        l.getId(),
                        l.getLeaveType(),
                        l.getStartDate(),
                        l.getEndDate(),
                        l.getReason(),
                        l.getStatus().name(),
                        l.getCreatedAt(),
                        l.getReviewedAt()
                ))
                .toList();

        return new EmployeeLeaveResponse(
                true,
                "Standard company leave policy active.",
                List.of(
                        Map.of("value", "CASUAL", "label", "Casual Leave"),
                        Map.of("value", "SICK", "label", "Sick Leave"),
                        Map.of("value", "EARNED", "label", "Earned Leave")
                ),
                List.of(
                        Map.of("type", "Casual Leave", "remainingLabel", "Policy-managed"),
                        Map.of("type", "Sick Leave", "remainingLabel", "Policy-managed")
                ),
                items,
                Map.of("policyConfirmed", true, "canSubmitLeave", true)
        );
    }

    @Override
    @Transactional
    public LeaveItemDto submitLeaveRequest(LeaveCreateRequest request, String ipAddress) {
        if (request.endDate().isBefore(request.startDate())) {
            throw new BusinessRuleException("INVALID_DATE_RANGE", "End date must be on or after start date.");
        }
        Long userId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        LeaveRequest leave = new LeaveRequest();
        leave.setUser(user);
        leave.setLeaveType(request.leaveType().trim().toUpperCase());
        leave.setStartDate(request.startDate());
        leave.setEndDate(request.endDate());
        leave.setReason(request.reason().trim());
        leave.setStatus(LeaveStatus.PENDING);

        LeaveRequest saved = leaveRepository.save(leave);
        helper.audit("LEAVE_REQUEST_SUBMITTED", "LEAVE_REQUEST", saved.getId(), ipAddress);

        return new LeaveItemDto(
                saved.getId(),
                saved.getLeaveType(),
                saved.getStartDate(),
                saved.getEndDate(),
                saved.getReason(),
                saved.getStatus().name(),
                saved.getCreatedAt(),
                saved.getReviewedAt()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeProfileDto getEmployeeProfile() {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        EmployeeProfile profile = employeeProfileRepository.findByUserId(userId).orElse(null);
        return toEmployeeProfileDto(user, profile);
    }

    @Override
    @Transactional
    public EmployeeProfileDto updateEmployeeProfile(EmployeeProfileUpdateRequest request, String ipAddress) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        if (request.phone() != null) {
            user.setPhone(helper.trimToNull(request.phone()));
        }
        Map<String, Boolean> prefs = new LinkedHashMap<>(authMapper.readPreferences(user.getPreferencesJson()));
        if (request.notifyTaskAssignments() != null) prefs.put("notifyTaskAssignments", request.notifyTaskAssignments());
        if (request.notifyDueDateReminders() != null) prefs.put("notifyDueDateReminders", request.notifyDueDateReminders());
        if (request.notifyProjectUpdates() != null) prefs.put("notifyProjectUpdates", request.notifyProjectUpdates());
        if (request.notifyDailyDigest() != null) prefs.put("notifyDailyDigest", request.notifyDailyDigest());
        user.setPreferencesJson(authMapper.writePreferences(prefs));
        User savedUser = userRepository.save(user);

        EmployeeProfile profile = employeeProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    EmployeeProfile created = new EmployeeProfile();
                    created.setUser(savedUser);
                    created.setEmployeeCode(String.format("FS-%03d", employeeProfileRepository.count() + 101));
                    created.setDesignation(helper.firstNonBlank(savedUser.getJobTitle(), "Employee"));
                    created.setDepartment(helper.firstNonBlank(savedUser.getDepartment(), "Delivery"));
                    return created;
                });

        if (request.location() != null) {
            profile.setLocation(helper.trimToNull(request.location()));
        }
        if (request.bio() != null) {
            profile.setBio(helper.trimToNull(request.bio()));
        }
        if (request.phone() != null) {
            profile.setWorkPhone(helper.trimToNull(request.phone()));
        }
        EmployeeProfile savedProfile = employeeProfileRepository.save(profile);
        helper.audit("EMPLOYEE_PROFILE_UPDATED", "EMPLOYEE_PROFILE", savedProfile.getId(), ipAddress);

        return toEmployeeProfileDto(savedUser, savedProfile);
    }

    private void verifyProjectAssignment(Project project, Long userId) {
        if (SecurityUtils.isCompanyAdmin()) {
            return;
        }
        boolean isOwner = project.getOwner() != null && project.getOwner().getId().equals(userId);
        boolean isMember = projectMemberRepository.existsByProjectIdAndUserId(project.getId(), userId);
        if (!isOwner && !isMember) {
            throw new ForbiddenException("You are not assigned to this project.");
        }
    }

    private Task requireAssignedTask(Long id) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        Task task = taskRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found."));
        if (!SecurityUtils.isCompanyAdmin()) {
            if (task.getAssignee() == null || !task.getAssignee().getId().equals(userId)) {
                throw new ForbiddenException("You can only view or update tasks assigned to you.");
            }
        }
        return task;
    }

    private EmployeeProfileDto toEmployeeProfileDto(User user, EmployeeProfile profile) {
        String roleName = user.getRoles().isEmpty()
                ? "EMPLOYEE"
                : user.getRoles().iterator().next().getCode().name();
        return new EmployeeProfileDto(
                user.getId(),
                profile != null ? profile.getEmployeeCode() : String.format("FS-%03d", user.getId()),
                user.getFullName(),
                user.getEmail(),
                roleName,
                profile != null ? profile.getDesignation() : helper.firstNonBlank(user.getJobTitle(), "Staff Member"),
                profile != null ? profile.getDepartment() : helper.firstNonBlank(user.getDepartment(), "Delivery"),
                profile != null && profile.getManager() != null ? profile.getManager().getFullName() : null,
                profile != null && profile.getWorkPhone() != null ? profile.getWorkPhone() : user.getPhone(),
                profile != null ? profile.getLocation() : null,
                profile != null ? profile.getBio() : null,
                authMapper.readPreferences(user.getPreferencesJson())
        );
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

    @Override
    @Transactional(readOnly = true)
    public List<Map<String, Object>> listAssignableStaff() {
        return userRepository.findAll().stream()
                .filter(u -> u.getDeletedAt() == null && u.getStatus() == com.friendship.enums.UserStatus.ACTIVE)
                .filter(u -> u.getRoles().stream().anyMatch(r -> r.getCode() != com.friendship.enums.RoleCode.CLIENT))
                .sorted(java.util.Comparator.comparing(User::getFullName, String.CASE_INSENSITIVE_ORDER))
                .map(u -> {
                    String role = u.getRoles().isEmpty()
                            ? "EMPLOYEE"
                            : u.getRoles().iterator().next().getCode().name();
                    Map<String, Object> item = new java.util.LinkedHashMap<>();
                    item.put("id", u.getId());
                    item.put("name", u.getFullName());
                    item.put("fullName", u.getFullName());
                    item.put("email", u.getEmail());
                    item.put("role", role);
                    item.put("department", u.getDepartment());
                    item.put("jobTitle", u.getJobTitle());
                    return item;
                })
                .toList();
    }
}
