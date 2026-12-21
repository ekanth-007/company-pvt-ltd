package com.friendship.service.impl;

import com.friendship.dto.request.CompanyWorkflowRequests.DepartmentUpsertRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.DesignationUpsertRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.LeaveDecisionRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.TeamMemberInput;
import com.friendship.dto.request.CompanyWorkflowRequests.TeamUpsertRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.AdminAttendanceDto;
import com.friendship.dto.response.CompanyWorkflowResponses.AdminLeaveDto;
import com.friendship.dto.response.CompanyWorkflowResponses.DepartmentDto;
import com.friendship.dto.response.CompanyWorkflowResponses.DesignationDto;
import com.friendship.dto.response.CompanyWorkflowResponses.TeamDto;
import com.friendship.dto.response.CompanyWorkflowResponses.TeamMemberEntryDto;
import com.friendship.entity.AttendanceRecord;
import com.friendship.entity.Department;
import com.friendship.entity.Designation;
import com.friendship.entity.LeaveRequest;
import com.friendship.entity.Team;
import com.friendship.entity.TeamMember;
import com.friendship.entity.User;
import com.friendship.enums.LeaveStatus;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.DuplicateResourceException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.DepartmentRepository;
import com.friendship.repository.DesignationRepository;
import com.friendship.repository.LeaveRequestRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.TeamMemberRepository;
import com.friendship.repository.TeamRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.CompanyStructureService;
import com.friendship.service.NotificationService;
import java.time.Instant;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CompanyStructureServiceImpl implements CompanyStructureService {

    private final DepartmentRepository departmentRepository;
    private final DesignationRepository designationRepository;
    private final TeamRepository teamRepository;
    private final TeamMemberRepository teamMemberRepository;
    private final LeaveRequestRepository leaveRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final CrmLookupHelper helper;

    @Override
    @Transactional(readOnly = true)
    public List<DepartmentDto> listDepartments() {
        return departmentRepository.findAllByOrderByNameAsc().stream()
                .map(this::toDepartmentDto)
                .toList();
    }

    @Override
    @Transactional
    public DepartmentDto createDepartment(DepartmentUpsertRequest request, String ipAddress) {
        String name = request.name().trim();
        String code = request.code().trim().toUpperCase();
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Department name '" + name + "' already exists.");
        }
        if (departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Department code '" + code + "' already exists.");
        }
        Department dept = new Department();
        dept.setName(name);
        dept.setCode(code);
        dept.setHeadUser(resolveUser(request.headUserId()));
        dept.setDescription(helper.trimToNull(request.description()));
        dept.setActive(request.active() == null || request.active());
        Department saved = departmentRepository.save(dept);
        helper.audit("DEPARTMENT_CREATED", "DEPARTMENT", saved.getId(), ipAddress);
        return toDepartmentDto(saved);
    }

    @Override
    @Transactional
    public DepartmentDto updateDepartment(Long id, DepartmentUpsertRequest request, String ipAddress) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));
        String name = request.name().trim();
        String code = request.code().trim().toUpperCase();
        if (!name.equalsIgnoreCase(dept.getName()) && departmentRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Department name '" + name + "' already exists.");
        }
        if (!code.equalsIgnoreCase(dept.getCode()) && departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Department code '" + code + "' already exists.");
        }
        dept.setName(name);
        dept.setCode(code);
        dept.setHeadUser(resolveUser(request.headUserId()));
        dept.setDescription(helper.trimToNull(request.description()));
        if (request.active() != null) {
            dept.setActive(request.active());
        }
        Department saved = departmentRepository.save(dept);
        helper.audit("DEPARTMENT_UPDATED", "DEPARTMENT", saved.getId(), ipAddress);
        return toDepartmentDto(saved);
    }

    @Override
    @Transactional
    public void deleteDepartment(Long id, String ipAddress) {
        Department dept = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));
        dept.setActive(false);
        departmentRepository.save(dept);
        helper.audit("DEPARTMENT_DEACTIVATED", "DEPARTMENT", id, ipAddress);
    }

    @Override
    @Transactional(readOnly = true)
    public List<DesignationDto> listDesignations(Long departmentId) {
        List<Designation> items = departmentId != null
                ? designationRepository.findByDepartmentIdOrderByNameAsc(departmentId)
                : designationRepository.findAllByOrderByNameAsc();
        return items.stream().map(this::toDesignationDto).toList();
    }

    @Override
    @Transactional
    public DesignationDto createDesignation(DesignationUpsertRequest request, String ipAddress) {
        String name = request.name().trim();
        if (designationRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Designation '" + name + "' already exists.");
        }
        Designation des = new Designation();
        des.setName(name);
        des.setDepartment(resolveDepartment(request.departmentId()));
        des.setLevelLabel(helper.trimToNull(request.levelLabel()));
        des.setActive(request.active() == null || request.active());
        Designation saved = designationRepository.save(des);
        helper.audit("DESIGNATION_CREATED", "DESIGNATION", saved.getId(), ipAddress);
        return toDesignationDto(saved);
    }

    @Override
    @Transactional
    public DesignationDto updateDesignation(Long id, DesignationUpsertRequest request, String ipAddress) {
        Designation des = designationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Designation not found."));
        String name = request.name().trim();
        if (!name.equalsIgnoreCase(des.getName()) && designationRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Designation '" + name + "' already exists.");
        }
        des.setName(name);
        des.setDepartment(resolveDepartment(request.departmentId()));
        des.setLevelLabel(helper.trimToNull(request.levelLabel()));
        if (request.active() != null) {
            des.setActive(request.active());
        }
        Designation saved = designationRepository.save(des);
        helper.audit("DESIGNATION_UPDATED", "DESIGNATION", saved.getId(), ipAddress);
        return toDesignationDto(saved);
    }

    @Override
    @Transactional
    public void deleteDesignation(Long id, String ipAddress) {
        Designation des = designationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Designation not found."));
        des.setActive(false);
        designationRepository.save(des);
        helper.audit("DESIGNATION_DEACTIVATED", "DESIGNATION", id, ipAddress);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TeamDto> listTeams() {
        List<Team> teams = SecurityUtils.isProjectScopedStaffRole()
                ? teamRepository.findAccessibleToUser(SecurityUtils.requireCurrentUser().getId())
                : teamRepository.findAllByOrderByNameAsc();
        Map<Long, Long> openTaskCountsByUser = computeOpenTaskCountsByUser();
        return teams.stream().map(t -> toTeamDto(t, openTaskCountsByUser)).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TeamDto getTeam(Long id) {
        Team team = teamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        if (SecurityUtils.isProjectScopedStaffRole()) {
            Long currentUserId = SecurityUtils.requireCurrentUser().getId();
            boolean isLeader = team.getLeader() != null && team.getLeader().getId().equals(currentUserId);
            boolean isDeptHead = team.getDepartment() != null
                    && team.getDepartment().getHeadUser() != null
                    && team.getDepartment().getHeadUser().getId().equals(currentUserId);
            boolean isMember = teamMemberRepository.findByTeamIdAndUserId(team.getId(), currentUserId).isPresent();
            if (!isLeader && !isDeptHead && !isMember) {
                throw new ForbiddenException("You do not have permission to view this team.");
            }
        }
        return toTeamDto(team, computeOpenTaskCountsByUser());
    }

    @Override
    @Transactional
    public TeamDto createTeam(TeamUpsertRequest request, String ipAddress) {
        String name = request.name().trim();
        if (teamRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Team '" + name + "' already exists.");
        }
        Team team = new Team();
        team.setName(name);
        team.setDepartment(resolveDepartment(request.departmentId()));
        team.setLeader(resolveUser(request.leaderId()));
        team.setDescription(helper.trimToNull(request.description()));
        team.setActive(request.active() == null || request.active());
        Team saved = teamRepository.save(team);
        syncTeamMembers(saved, request);
        helper.audit("TEAM_CREATED", "TEAM", saved.getId(), ipAddress);
        return toTeamDto(saved, computeOpenTaskCountsByUser());
    }

    @Override
    @Transactional
    public TeamDto updateTeam(Long id, TeamUpsertRequest request, String ipAddress) {
        Team team = teamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        String name = request.name().trim();
        if (!name.equalsIgnoreCase(team.getName()) && teamRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Team '" + name + "' already exists.");
        }
        team.setName(name);
        team.setDepartment(resolveDepartment(request.departmentId()));
        team.setLeader(resolveUser(request.leaderId()));
        team.setDescription(helper.trimToNull(request.description()));
        if (request.active() != null) {
            team.setActive(request.active());
        }
        Team saved = teamRepository.save(team);
        if (request.members() != null || request.memberUserIds() != null) {
            syncTeamMembers(saved, request);
        }
        helper.audit("TEAM_UPDATED", "TEAM", saved.getId(), ipAddress);
        return toTeamDto(saved, computeOpenTaskCountsByUser());
    }

    @Override
    @Transactional
    public void deleteTeam(Long id, String ipAddress) {
        Team team = teamRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Team not found."));
        team.setActive(false);
        teamRepository.save(team);
        helper.audit("TEAM_DEACTIVATED", "TEAM", id, ipAddress);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminLeaveDto> listLeaveRequests(String status) {
        String upper = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";
        return leaveRepository.findAll().stream()
                .filter(lr -> "ALL".equals(upper) || lr.getStatus().name().equals(upper))
                .sorted(Comparator.comparing(LeaveRequest::getCreatedAt).reversed())
                .map(this::toAdminLeaveDto)
                .toList();
    }

    @Override
    @Transactional
    public AdminLeaveDto reviewLeaveRequest(Long id, LeaveDecisionRequest request, String ipAddress) {
        LeaveRequest lr = leaveRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave request not found."));
        if (request.status() == LeaveStatus.PENDING) {
            throw new BusinessRuleException("INVALID_LEAVE_DECISION", "Leave decision must be APPROVED, REJECTED, or CANCELLED.");
        }
        lr.setStatus(request.status());
        lr.setReviewedBy(helper.getCurrentActorOrNull());
        lr.setReviewedAt(Instant.now());
        LeaveRequest saved = leaveRepository.save(lr);
        helper.audit("LEAVE_" + request.status().name(), "LEAVE_REQUEST", saved.getId(), ipAddress);

        notificationService.notifyUser(
                saved.getUser(),
                PortalScope.EMPLOYEE,
                "Leave request " + saved.getStatus().name().toLowerCase(),
                "Your " + saved.getLeaveType() + " leave (" + saved.getStartDate() + " to " + saved.getEndDate() + ") was " + saved.getStatus().name() + ".",
                "LEAVE",
                saved.getStatus() == LeaveStatus.APPROVED ? NotificationSeverity.SUCCESS : NotificationSeverity.WARNING,
                "LEAVE_REQUEST",
                saved.getId(),
                "/employee/leave-requests",
                "View leave"
        );
        return toAdminLeaveDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminAttendanceDto> listRecentAttendance() {
        return attendanceRepository.findAll().stream()
                .sorted(Comparator.comparing(AttendanceRecord::getWorkDate).reversed()
                        .thenComparing(AttendanceRecord::getId).reversed())
                .limit(100)
                .map(a -> new AdminAttendanceDto(
                        a.getId(),
                        a.getUser().getId(),
                        a.getUser().getFullName(),
                        a.getUser().getEmail(),
                        a.getUser().getDepartment(),
                        a.getWorkDate(),
                        a.getCheckInAt(),
                        a.getCheckOutAt(),
                        a.getStatus().name()
                ))
                .toList();
    }

    private void syncTeamMembers(Team team, TeamUpsertRequest request) {
        List<TeamMember> existing = teamMemberRepository.findByTeamIdOrderByIdAsc(team.getId());
        if (!existing.isEmpty()) {
            teamMemberRepository.deleteAll(existing);
            teamMemberRepository.flush();
        }
        Map<Long, String> byUser = new LinkedHashMap<>();
        if (request.memberUserIds() != null) {
            for (Long uid : request.memberUserIds()) {
                if (uid != null) {
                    byUser.put(uid, "MEMBER");
                }
            }
        }
        if (request.members() != null) {
            for (TeamMemberInput input : request.members()) {
                if (input.userId() != null) {
                    byUser.put(input.userId(), helper.firstNonBlank(input.roleInTeam(), "MEMBER"));
                }
            }
        }
        for (Map.Entry<Long, String> entry : byUser.entrySet()) {
            User memberUser = userRepository.findByIdAndDeletedAtIsNull(entry.getKey())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found: " + entry.getKey()));
            TeamMember tm = new TeamMember();
            tm.setTeam(team);
            tm.setUser(memberUser);
            tm.setRoleInTeam(entry.getValue());
            teamMemberRepository.save(tm);
        }
    }

    private Map<Long, Long> computeOpenTaskCountsByUser() {
        return taskRepository.findAll().stream()
                .filter(t -> t.getDeletedAt() == null
                        && t.getAssignee() != null
                        && t.getStatus() != null
                        && !t.getStatus().isCompleted())
                .collect(Collectors.groupingBy(t -> t.getAssignee().getId(), Collectors.counting()));
    }

    private User resolveUser(Long userId) {
        if (userId == null) {
            return null;
        }
        return userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }

    private Department resolveDepartment(Long departmentId) {
        if (departmentId == null) {
            return null;
        }
        return departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));
    }

    private DepartmentDto toDepartmentDto(Department d) {
        return new DepartmentDto(
                d.getId(),
                d.getName(),
                d.getCode(),
                d.getHeadUser() != null ? d.getHeadUser().getId() : null,
                d.getHeadUser() != null ? d.getHeadUser().getFullName() : null,
                d.getDescription(),
                d.isActive(),
                d.getCreatedAt(),
                d.getUpdatedAt()
        );
    }

    private DesignationDto toDesignationDto(Designation d) {
        return new DesignationDto(
                d.getId(),
                d.getName(),
                d.getDepartment() != null ? d.getDepartment().getId() : null,
                d.getDepartment() != null ? d.getDepartment().getName() : null,
                d.getLevelLabel(),
                d.isActive(),
                d.getCreatedAt(),
                d.getUpdatedAt()
        );
    }

    private TeamDto toTeamDto(Team team, Map<Long, Long> openTaskCountsByUser) {
        List<TeamMemberEntryDto> memberDtos = teamMemberRepository.findByTeamIdOrderByIdAsc(team.getId()).stream()
                .filter(tm -> tm.getUser() != null && tm.getUser().getDeletedAt() == null)
                .map(tm -> {
                    User u = tm.getUser();
                    long activeTasks = openTaskCountsByUser.getOrDefault(u.getId(), 0L);
                    return new TeamMemberEntryDto(
                            tm.getId(),
                            u.getId(),
                            u.getFullName(),
                            u.getEmail(),
                            u.getJobTitle(),
                            tm.getRoleInTeam(),
                            activeTasks
                    );
                })
                .toList();
        long totalTasks = memberDtos.stream().mapToLong(TeamMemberEntryDto::activeTaskCount).sum();
        return new TeamDto(
                team.getId(),
                team.getName(),
                team.getDepartment() != null ? team.getDepartment().getId() : null,
                team.getDepartment() != null ? team.getDepartment().getName() : null,
                team.getLeader() != null ? team.getLeader().getId() : null,
                team.getLeader() != null ? team.getLeader().getFullName() : null,
                team.getDescription(),
                team.isActive(),
                totalTasks,
                memberDtos,
                team.getCreatedAt(),
                team.getUpdatedAt()
        );
    }

    private AdminLeaveDto toAdminLeaveDto(LeaveRequest lr) {
        return new AdminLeaveDto(
                lr.getId(),
                lr.getUser().getId(),
                lr.getUser().getFullName(),
                lr.getUser().getEmail(),
                lr.getUser().getDepartment(),
                lr.getLeaveType(),
                lr.getStartDate(),
                lr.getEndDate(),
                lr.getReason(),
                lr.getStatus().name(),
                lr.getReviewedBy() != null ? lr.getReviewedBy().getFullName() : null,
                lr.getReviewedAt(),
                lr.getCreatedAt()
        );
    }
}
