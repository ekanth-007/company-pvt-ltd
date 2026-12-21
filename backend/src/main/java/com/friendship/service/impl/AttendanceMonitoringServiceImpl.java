package com.friendship.service.impl;

import com.friendship.config.AttendanceClockConfig.SwitchableClock;
import com.friendship.dto.request.AttendanceMonitoringRequests.LateLoginApprovalRequest;
import com.friendship.dto.request.AttendanceMonitoringRequests.LateLoginRejectionRequest;
import com.friendship.dto.request.AttendanceMonitoringRequests.OfficeAttendancePolicyUpdateRequest;
import com.friendship.dto.request.AttendanceMonitoringRequests.RevokeLatePermissionRequest;
import com.friendship.dto.response.AttendanceMonitoringResponses.AdminAttendanceMonitoringDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.AttendanceAuditLogDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.AttendanceOverviewSummaryDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.LateLoginPermissionDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.LoginAttemptDto;
import com.friendship.dto.response.AttendanceMonitoringResponses.OfficeAttendancePolicyDto;
import com.friendship.entity.AttendanceAuditLog;
import com.friendship.entity.AttendanceRecord;
import com.friendship.entity.EmployeeLateLoginPermission;
import com.friendship.entity.EmployeeLoginAttempt;
import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.OfficeAttendancePolicy;
import com.friendship.entity.User;
import com.friendship.enums.AttendanceStatus;
import com.friendship.enums.LateLoginApprovalStatus;
import com.friendship.enums.LoginAttemptOutcome;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.enums.RoleCode;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.LateLoginDeniedException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.repository.AttendanceAuditLogRepository;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.EmployeeLateLoginPermissionRepository;
import com.friendship.repository.EmployeeLoginAttemptRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.OfficeAttendancePolicyRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.AttendanceMonitoringService;
import com.friendship.service.NotificationService;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
@RequiredArgsConstructor
public class AttendanceMonitoringServiceImpl implements AttendanceMonitoringService {

    public static final String LATE_LOGIN_DENIED_MESSAGE =
            "Your login has been denied because the permitted login time of 10:00 AM has passed. Please contact your Admin for late login approval.";
    public static final String HOLIDAY_LOGIN_DENIED_MESSAGE =
            "Your login has been denied because today is marked as a company holiday. Please contact your Admin for login approval.";

    private static final Long POLICY_ID = 1L;
    private static final ZoneId DEFAULT_ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter IST_TIMESTAMP_FMT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss z").withZone(DEFAULT_ZONE);

    private final SwitchableClock attendanceClock;
    private final OfficeAttendancePolicyRepository policyRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final EmployeeLateLoginPermissionRepository permissionRepository;
    private final EmployeeLoginAttemptRepository loginAttemptRepository;
    private final AttendanceAuditLogRepository auditLogRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final PlatformTransactionManager transactionManager;

    @Override
    @Transactional(noRollbackFor = LateLoginDeniedException.class)
    public void enforceEmployeeLoginPolicyAndRecordAttendance(User user, String ipAddress, String deviceInfo) {
        if (!requiresStrictEmployeeCutoff(user)) {
            return;
        }

        OfficeAttendancePolicy policy = getOrCreateDefaultPolicy();
        ZoneId zoneId = resolveZone(policy.getTimezone());
        Instant now = attendanceClock.instant();
        ZonedDateTime nowZoned = ZonedDateTime.ofInstant(now, zoneId);
        LocalDate attendanceDate = nowZoned.toLocalDate();
        LocalTime currentTime = nowZoned.toLocalTime();

        Set<LocalDate> holidays = parseHolidays(policy.getHolidaysCsv());
        boolean isHoliday = holidays.contains(attendanceDate);
        boolean onOrBeforeCutoff = currentTime.isBefore(policy.getLateStartsLocalTime());
        String employeeCode = resolveEmployeeCode(user.getId());
        String cleanIp = trimToLength(ipAddress, 64);
        String cleanDevice = trimToLength(deviceInfo, 500);

        List<EmployeeLateLoginPermission> todayPermissions =
                permissionRepository.findByEmployeeIdAndAttendanceDateOrderByIdDesc(user.getId(), attendanceDate);

        EmployeeLateLoginPermission activeApproved = findAndExpireApprovedPermission(todayPermissions, now, user, cleanIp);
        boolean hasRevoked = todayPermissions.stream()
                .anyMatch(p -> p.getApprovalStatus() == LateLoginApprovalStatus.REVOKED);

        AttendanceRecord existingRecord = attendanceRepository
                .findByUserIdAndWorkDate(user.getId(), attendanceDate)
                .orElse(null);

        // Revoked late permission blocks subsequent logins immediately.
        if (hasRevoked && activeApproved == null && (!onOrBeforeCutoff || isHoliday || existingRecord == null || existingRecord.getStatus() == AttendanceStatus.LATE)) {
            recordDeniedLogin(user, employeeCode, attendanceDate, now, isHoliday ? "HOLIDAY" : "LATE_LOGIN",
                    cleanIp, cleanDevice, todayPermissions, false);
            throw new LateLoginDeniedException(
                    isHoliday ? "HOLIDAY" : "LATE_LOGIN",
                    isHoliday ? HOLIDAY_LOGIN_DENIED_MESSAGE : LATE_LOGIN_DENIED_MESSAGE
            );
        }

        if (isHoliday && activeApproved == null) {
            recordDeniedLogin(user, employeeCode, attendanceDate, now, "HOLIDAY",
                    cleanIp, cleanDevice, todayPermissions, true);
            throw new LateLoginDeniedException("HOLIDAY", HOLIDAY_LOGIN_DENIED_MESSAGE);
        }

        if (onOrBeforeCutoff && !isHoliday) {
            AttendanceRecord saved = ensureSingleDailyAttendance(
                    user, attendanceDate, now, AttendanceStatus.PRESENT, null, cleanIp);
            recordAttempt(user, employeeCode, now, attendanceDate,
                    LoginAttemptOutcome.ALLOWED_ON_TIME, null, null, cleanIp, cleanDevice);
            writeAudit(user, user, saved.getId(), null, "LOGIN_ATTENDANCE_PRESENT",
                    "{\"workDate\":\"" + attendanceDate + "\"}", cleanIp);
            return;
        }

        // Already clocked in earlier today as PRESENT (and no revocation) -> let them resume session without overwriting check-in.
        if (!isHoliday && existingRecord != null && existingRecord.getStatus() == AttendanceStatus.PRESENT && !hasRevoked) {
            recordAttempt(user, employeeCode, now, attendanceDate,
                    LoginAttemptOutcome.ALLOWED_ON_TIME, null, null, cleanIp, cleanDevice);
            return;
        }

        // Late login (10:01 AM+) or Holiday login: requires valid Admin approval.
        if (activeApproved != null) {
            if (activeApproved.getUsedAt() == null) {
                activeApproved.setUsedAt(now);
                permissionRepository.save(activeApproved);
            }
            AttendanceRecord saved = ensureSingleDailyAttendance(
                    user, attendanceDate, now, AttendanceStatus.LATE, activeApproved.getId(), cleanIp);
            recordAttempt(user, employeeCode, now, attendanceDate,
                    LoginAttemptOutcome.ALLOWED_LATE_APPROVED, null, activeApproved.getId(), cleanIp, cleanDevice);
            writeAudit(user, user, saved.getId(), activeApproved.getId(), "LOGIN_ATTENDANCE_LATE_APPROVED",
                    "{\"workDate\":\"" + attendanceDate + "\",\"permissionId\":" + activeApproved.getId() + "}", cleanIp);
            return;
        }

        // Denied: no valid Admin approval exists.
        boolean createPendingIfMissing = !hasRevoked
                && todayPermissions.stream().noneMatch(p -> p.getApprovalStatus() == LateLoginApprovalStatus.REJECTED);
        recordDeniedLogin(user, employeeCode, attendanceDate, now,
                isHoliday ? "HOLIDAY" : "LATE_LOGIN",
                cleanIp, cleanDevice, todayPermissions, createPendingIfMissing);
        throw new LateLoginDeniedException(
                isHoliday ? "HOLIDAY" : "LATE_LOGIN",
                isHoliday ? HOLIDAY_LOGIN_DENIED_MESSAGE : LATE_LOGIN_DENIED_MESSAGE
        );
    }

    @Override
    @Transactional(readOnly = true)
    public AttendanceOverviewSummaryDto getAdminSummary(LocalDate date) {
        OfficeAttendancePolicy policy = getOrCreateDefaultPolicy();
        ZoneId zoneId = resolveZone(policy.getTimezone());
        ZonedDateTime nowZoned = ZonedDateTime.ofInstant(attendanceClock.instant(), zoneId);
        LocalDate targetDate = date != null ? date : nowZoned.toLocalDate();

        Set<DayOfWeek> workingDays = parseWorkingDays(policy.getWorkingDaysCsv());
        Set<LocalDate> holidays = parseHolidays(policy.getHolidaysCsv());
        boolean isHoliday = holidays.contains(targetDate);
        boolean isWorkingDay = !isHoliday && workingDays.contains(targetDate.getDayOfWeek());

        long totalEmployees = userRepository.countActiveUsersByRole(RoleCode.EMPLOYEE);
        List<AttendanceRecord> dayRecords = attendanceRepository.findByWorkDateOrderByCheckInAtAsc(targetDate);

        long presentToday = dayRecords.stream()
                .filter(r -> r.getStatus() == AttendanceStatus.PRESENT)
                .count();
        long lateToday = dayRecords.stream()
                .filter(r -> r.getStatus() == AttendanceStatus.LATE)
                .count();
        long attendedCount = dayRecords.stream()
                .filter(r -> r.getStatus() != AttendanceStatus.ABSENT)
                .count();
        long absentToday = isWorkingDay ? Math.max(0L, totalEmployees - attendedCount) : 0L;

        long pendingLateRequests = permissionRepository
                .searchPermissions(targetDate, LateLoginApprovalStatus.PENDING, null)
                .size();
        long deniedLoginAttempts = loginAttemptRepository
                .searchAttempts(targetDate, LoginAttemptOutcome.DENIED_LATE_LOGIN, null)
                .size()
                + loginAttemptRepository
                .searchAttempts(targetDate, LoginAttemptOutcome.DENIED_HOLIDAY, null)
                .size();

        return new AttendanceOverviewSummaryDto(
                targetDate,
                zoneId.getId(),
                nowZoned.toLocalTime().format(TIME_FMT) + " (" + zoneId.getId() + ")",
                isWorkingDay,
                isHoliday,
                totalEmployees,
                presentToday,
                lateToday,
                absentToday,
                pendingLateRequests,
                deniedLoginAttempts
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminAttendanceMonitoringDto> getTodayAttendance(LocalDate date) {
        LocalDate targetDate = date != null ? date : currentAttendanceDate();
        List<AttendanceRecord> records = attendanceRepository.findByWorkDateOrderByCheckInAtAsc(targetDate);
        Map<Long, String> codeMap = loadEmployeeCodeMap();
        return records.stream().map(r -> toAttendanceDto(r, codeMap)).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<LoginAttemptDto> getLoginAttempts(LocalDate date, String outcome, Long employeeId) {
        LoginAttemptOutcome outcomeEnum = parseAttemptOutcome(outcome);
        return loginAttemptRepository.searchAttempts(date, outcomeEnum, employeeId).stream()
                .map(this::toAttemptDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<LateLoginPermissionDto> getLateRequests(LocalDate date, String status, Long employeeId) {
        LateLoginApprovalStatus statusEnum = parseApprovalStatus(status);
        Map<Long, String> codeMap = loadEmployeeCodeMap();
        return permissionRepository.searchPermissions(date, statusEnum, employeeId).stream()
                .map(p -> toPermissionDto(p, codeMap))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminAttendanceMonitoringDto> getAttendanceHistory(
            Long employeeId, LocalDate fromDate, LocalDate toDate, String search) {
        String cleanSearch = (search != null && !search.isBlank()) ? search.trim() : null;
        Map<Long, String> codeMap = loadEmployeeCodeMap();
        return attendanceRepository.searchAttendanceHistory(employeeId, fromDate, toDate, cleanSearch)
                .stream()
                .map(r -> toAttendanceDto(r, codeMap))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AttendanceAuditLogDto> getAuditLogs(Long employeeId) {
        List<AttendanceAuditLog> logs = employeeId != null
                ? auditLogRepository.findByEmployeeIdOrderByCreatedAtDesc(employeeId)
                : auditLogRepository.findTop100ByOrderByCreatedAtDesc();
        return logs.stream()
                .map(l -> new AttendanceAuditLogDto(
                        l.getId(),
                        l.getEmployee().getId(),
                        l.getEmployee().getFullName(),
                        l.getActorUser() != null ? l.getActorUser().getFullName() : "System",
                        l.getAction(),
                        l.getDetailsJson(),
                        l.getIpAddress(),
                        l.getCreatedAt()
                ))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public OfficeAttendancePolicyDto getPolicy() {
        return toPolicyDto(getOrCreateDefaultPolicy());
    }

    @Override
    @Transactional
    public OfficeAttendancePolicyDto updatePolicy(OfficeAttendancePolicyUpdateRequest request, String ipAddress) {
        ZoneId validatedZone;
        try {
            validatedZone = ZoneId.of(request.timezone().trim());
        } catch (Exception ex) {
            throw new BusinessRuleException("INVALID_TIMEZONE", "Invalid timezone ID: " + request.timezone());
        }

        Set<DayOfWeek> parsedDays = new LinkedHashSet<>();
        for (String day : request.workingDays()) {
            try {
                parsedDays.add(DayOfWeek.valueOf(day.trim().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException ex) {
                throw new BusinessRuleException("INVALID_WORKING_DAY", "Invalid working day: " + day);
            }
        }
        if (parsedDays.isEmpty()) {
            throw new BusinessRuleException("INVALID_WORKING_DAY", "At least one working day is required.");
        }

        Set<LocalDate> parsedHolidays = new LinkedHashSet<>();
        if (request.holidays() != null) {
            for (String h : request.holidays()) {
                if (h == null || h.isBlank()) continue;
                try {
                    parsedHolidays.add(LocalDate.parse(h.trim()));
                } catch (Exception ex) {
                    throw new BusinessRuleException("INVALID_HOLIDAY_DATE", "Invalid holiday date (expected YYYY-MM-DD): " + h);
                }
            }
        }

        User actor = resolveCurrentUser();
        OfficeAttendancePolicy policy = getOrCreateDefaultPolicy();
        policy.setTimezone(validatedZone.getId());
        policy.setWorkingDaysCsv(parsedDays.stream().map(DayOfWeek::name).collect(Collectors.joining(",")));
        policy.setHolidaysCsv(parsedHolidays.stream().map(LocalDate::toString).collect(Collectors.joining(",")));
        policy.setUpdatedBy(actor != null ? actor.getId() : null);
        policy.setUpdatedAt(attendanceClock.instant());
        OfficeAttendancePolicy saved = policyRepository.save(policy);
        if (actor != null) {
            writeAudit(actor, actor, null, null, "POLICY_UPDATED",
                    "{\"timezone\":\"" + saved.getTimezone() + "\",\"workingDays\":\"" + saved.getWorkingDaysCsv() + "\"}",
                    ipAddress);
        }
        return toPolicyDto(saved);
    }

    @Override
    @Transactional
    public LateLoginPermissionDto approveLateLogin(
            Long employeeId, LateLoginApprovalRequest request, String ipAddress) {
        User actor = requireAdminActorNotSelf(employeeId, "You cannot approve your own late login.");
        User employee = userRepository.findByIdAndDeletedAtIsNull(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee user not found."));

        OfficeAttendancePolicy policy = getOrCreateDefaultPolicy();
        ZoneId zoneId = resolveZone(policy.getTimezone());
        Instant now = attendanceClock.instant();
        LocalDate targetDate = (request != null && request.attendanceDate() != null)
                ? request.attendanceDate()
                : ZonedDateTime.ofInstant(now, zoneId).toLocalDate();

        Instant expiresAt = (request != null && request.expiresAt() != null)
                ? request.expiresAt()
                : targetDate.atTime(23, 59, 59).atZone(zoneId).toInstant();
        if (!expiresAt.isAfter(now)) {
            throw new BusinessRuleException("INVALID_EXPIRY", "Approval expiry time must be in the future.");
        }

        EmployeeLateLoginPermission permission = permissionRepository
                .findTopByEmployeeIdAndAttendanceDateAndApprovalStatusOrderByIdDesc(
                        employeeId, targetDate, LateLoginApprovalStatus.PENDING)
                .orElseGet(EmployeeLateLoginPermission::new);

        permission.setEmployee(employee);
        permission.setAttendanceDate(targetDate);
        permission.setApprovalStatus(LateLoginApprovalStatus.APPROVED);
        permission.setApprovedByAdmin(actor);
        permission.setApprovalReason(trimToNull(request != null ? request.reason() : null));
        if (permission.getApprovalReason() == null) {
            permission.setApprovalReason("Approved by Admin");
        }
        permission.setApprovedAt(now);
        permission.setExpiresAt(expiresAt);
        permission.setRevokedAt(null);
        permission.setRevokedByAdmin(null);
        permission.setRevokedReason(null);

        EmployeeLateLoginPermission saved = permissionRepository.save(permission);

        notificationService.notifyUser(
                employee,
                PortalScope.EMPLOYEE,
                "Late login approved for " + targetDate,
                "Admin approved your late login for " + targetDate + ". Reason: " + saved.getApprovalReason()
                        + ". You may now sign in.",
                "ATTENDANCE",
                NotificationSeverity.INFO,
                "LATE_LOGIN_PERMISSION",
                saved.getId(),
                "/employee/attendance",
                "View My Attendance"
        );

        writeAudit(employee, actor, null, saved.getId(), "LATE_LOGIN_APPROVED",
                "{\"attendanceDate\":\"" + targetDate + "\"}", ipAddress);

        return toPermissionDto(saved, loadEmployeeCodeMap());
    }

    @Override
    @Transactional
    public LateLoginPermissionDto rejectLateLogin(
            Long employeeId, LateLoginRejectionRequest request, String ipAddress) {
        User actor = requireAdminActorNotSelf(employeeId, "You cannot reject your own late login.");
        User employee = userRepository.findByIdAndDeletedAtIsNull(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee user not found."));

        Instant now = attendanceClock.instant();
        LocalDate targetDate = (request != null && request.attendanceDate() != null)
                ? request.attendanceDate()
                : currentAttendanceDate();

        EmployeeLateLoginPermission permission = permissionRepository
                .findTopByEmployeeIdAndAttendanceDateAndApprovalStatusOrderByIdDesc(
                        employeeId, targetDate, LateLoginApprovalStatus.PENDING)
                .orElseGet(EmployeeLateLoginPermission::new);

        permission.setEmployee(employee);
        permission.setAttendanceDate(targetDate);
        permission.setApprovalStatus(LateLoginApprovalStatus.REJECTED);
        permission.setApprovedByAdmin(actor);
        permission.setApprovalReason(trimToNull(request != null ? request.reason() : null));
        if (permission.getApprovalReason() == null) {
            permission.setApprovalReason("Late login request rejected by Admin.");
        }
        permission.setApprovedAt(now);

        EmployeeLateLoginPermission saved = permissionRepository.save(permission);

        notificationService.notifyUser(
                employee,
                PortalScope.EMPLOYEE,
                "Late login rejected for " + targetDate,
                "Admin rejected your late login request for " + targetDate + ". Reason: " + saved.getApprovalReason(),
                "ATTENDANCE",
                NotificationSeverity.WARNING,
                "LATE_LOGIN_PERMISSION",
                saved.getId(),
                "/employee/attendance",
                "View Attendance"
        );

        writeAudit(employee, actor, null, saved.getId(), "LATE_LOGIN_REJECTED",
                "{\"attendanceDate\":\"" + targetDate + "\"}", ipAddress);

        return toPermissionDto(saved, loadEmployeeCodeMap());
    }

    @Override
    @Transactional
    public LateLoginPermissionDto revokePermission(
            Long permissionId, RevokeLatePermissionRequest request, String ipAddress) {
        EmployeeLateLoginPermission permission = permissionRepository.findById(permissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Late login permission not found."));

        User actor = requireAdminActorNotSelf(
                permission.getEmployee().getId(),
                "You cannot revoke your own attendance permission."
        );

        Instant now = attendanceClock.instant();
        permission.setApprovalStatus(LateLoginApprovalStatus.REVOKED);
        permission.setRevokedAt(now);
        permission.setRevokedByAdmin(actor);
        permission.setRevokedReason(trimToNull(request != null ? request.reason() : null));
        if (permission.getRevokedReason() == null) {
            permission.setRevokedReason("Permission revoked by Admin.");
        }

        EmployeeLateLoginPermission saved = permissionRepository.save(permission);

        notificationService.notifyUser(
                permission.getEmployee(),
                PortalScope.EMPLOYEE,
                "Late login permission revoked",
                "Your late login permission for " + permission.getAttendanceDate()
                        + " was revoked. Reason: " + saved.getRevokedReason(),
                "ATTENDANCE",
                NotificationSeverity.WARNING,
                "LATE_LOGIN_PERMISSION",
                saved.getId(),
                "/employee/attendance",
                "View Attendance"
        );

        writeAudit(permission.getEmployee(), actor, null, saved.getId(), "LATE_LOGIN_REVOKED",
                "{\"permissionId\":" + saved.getId() + "}", ipAddress);

        return toPermissionDto(saved, loadEmployeeCodeMap());
    }

    @Override
    @Transactional(readOnly = true)
    public String exportAttendanceCsv(Long employeeId, LocalDate fromDate, LocalDate toDate, String search) {
        List<AdminAttendanceMonitoringDto> rows = getAttendanceHistory(employeeId, fromDate, toDate, search);
        StringBuilder sb = new StringBuilder();
        sb.append("Employee ID,Employee Name,Email,Department,Work Date,Check-In Time,Check-Out Time,Status,Working Duration\n");
        for (AdminAttendanceMonitoringDto r : rows) {
            sb.append(csv(r.employeeCode() != null ? r.employeeCode() : "EMP-" + r.employeeId())).append(',')
                    .append(csv(r.employeeName())).append(',')
                    .append(csv(r.email())).append(',')
                    .append(csv(r.department())).append(',')
                    .append(csv(r.workDate() != null ? r.workDate().toString() : "")).append(',')
                    .append(csv(r.checkInAt() != null ? IST_TIMESTAMP_FMT.format(r.checkInAt()) : "")).append(',')
                    .append(csv(r.checkOutAt() != null ? IST_TIMESTAMP_FMT.format(r.checkOutAt()) : "")).append(',')
                    .append(csv(r.status())).append(',')
                    .append(csv(r.workingDurationLabel()))
                    .append('\n');
        }
        return sb.toString();
    }

    private AttendanceRecord ensureSingleDailyAttendance(
            User user,
            LocalDate workDate,
            Instant checkInAt,
            AttendanceStatus status,
            Long latePermissionId,
            String ipAddress
    ) {
        // Per-(user, date) lock + REQUIRES_NEW insert prevents duplicate attendance under concurrent logins.
        String lockKey = ("ATTENDANCE_LOCK_" + user.getId() + "_" + workDate).intern();
        synchronized (lockKey) {
            AttendanceRecord existing = attendanceRepository.findByUserIdAndWorkDate(user.getId(), workDate).orElse(null);
            if (existing != null) {
                return existing;
            }
            TransactionTemplate requiresNew = new TransactionTemplate(transactionManager);
            requiresNew.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
            try {
                return requiresNew.execute(txStatus -> {
                    AttendanceRecord again = attendanceRepository.findByUserIdAndWorkDate(user.getId(), workDate).orElse(null);
                    if (again != null) {
                        return again;
                    }
                    AttendanceRecord created = new AttendanceRecord();
                    created.setUser(user);
                    created.setWorkDate(workDate);
                    created.setCheckInAt(checkInAt);
                    created.setStatus(status);
                    created.setLatePermissionId(latePermissionId);
                    created.setCheckInIp(ipAddress);
                    return attendanceRepository.saveAndFlush(created);
                });
            } catch (DataIntegrityViolationException ex) {
                return attendanceRepository.findByUserIdAndWorkDate(user.getId(), workDate)
                        .orElseThrow(() -> ex);
            }
        }
    }

    private EmployeeLateLoginPermission findAndExpireApprovedPermission(
            List<EmployeeLateLoginPermission> permissions,
            Instant now,
            User user,
            String ipAddress
    ) {
        for (EmployeeLateLoginPermission perm : permissions) {
            if (perm.getApprovalStatus() == LateLoginApprovalStatus.APPROVED) {
                if (perm.getRevokedAt() != null) {
                    continue;
                }
                if (perm.getExpiresAt() != null && !perm.getExpiresAt().isAfter(now)) {
                    perm.setApprovalStatus(LateLoginApprovalStatus.EXPIRED);
                    permissionRepository.save(perm);
                    writeAudit(user, null, null, perm.getId(), "LATE_LOGIN_PERMISSION_EXPIRED",
                            "{\"permissionId\":" + perm.getId() + "}", ipAddress);
                    continue;
                }
                return perm;
            }
        }
        return null;
    }

    private void recordDeniedLogin(
            User user,
            String employeeCode,
            LocalDate attendanceDate,
            Instant now,
            String rejectionReason,
            String ipAddress,
            String deviceInfo,
            List<EmployeeLateLoginPermission> existingPermissions,
            boolean createPendingIfMissing
    ) {
        EmployeeLateLoginPermission pending = existingPermissions.stream()
                .filter(p -> p.getApprovalStatus() == LateLoginApprovalStatus.PENDING)
                .findFirst()
                .orElse(null);

        if (pending == null && createPendingIfMissing) {
            EmployeeLateLoginPermission created = new EmployeeLateLoginPermission();
            created.setEmployee(user);
            created.setAttendanceDate(attendanceDate);
            created.setApprovalStatus(LateLoginApprovalStatus.PENDING);
            created.setRequestedLoginAt(now);
            pending = permissionRepository.save(created);

            notificationService.notifyRoles(
                    Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN),
                    PortalScope.ADMIN,
                    "Late login approval requested: " + user.getFullName(),
                    user.getFullName() + " attempted login after cutoff on " + attendanceDate + " (" + rejectionReason + ").",
                    "ATTENDANCE",
                    NotificationSeverity.WARNING,
                    "LATE_LOGIN_PERMISSION",
                    pending.getId(),
                    "/admin/attendance",
                    "Review Late Login Requests",
                    user.getId()
            );
        }

        LoginAttemptOutcome outcome = "HOLIDAY".equals(rejectionReason)
                ? LoginAttemptOutcome.DENIED_HOLIDAY
                : LoginAttemptOutcome.DENIED_LATE_LOGIN;

        recordAttempt(
                user,
                employeeCode,
                now,
                attendanceDate,
                outcome,
                rejectionReason,
                pending != null ? pending.getId() : null,
                ipAddress,
                deviceInfo
        );

        writeAudit(user, user, null, pending != null ? pending.getId() : null,
                "LOGIN_DENIED_" + rejectionReason,
                "{\"attendanceDate\":\"" + attendanceDate + "\",\"reason\":\"" + rejectionReason + "\"}",
                ipAddress);
    }

    private void recordAttempt(
            User user,
            String employeeCode,
            Instant attemptedAt,
            LocalDate attendanceDate,
            LoginAttemptOutcome outcome,
            String rejectionReason,
            Long latePermissionId,
            String ipAddress,
            String deviceInfo
    ) {
        EmployeeLoginAttempt attempt = new EmployeeLoginAttempt();
        attempt.setUser(user);
        attempt.setEmail(user.getEmail());
        attempt.setEmployeeCode(employeeCode);
        attempt.setAttemptedAt(attemptedAt);
        attempt.setAttendanceDate(attendanceDate);
        attempt.setOutcome(outcome);
        attempt.setRejectionReason(rejectionReason);
        attempt.setLatePermissionId(latePermissionId);
        attempt.setIpAddress(ipAddress);
        attempt.setDeviceInfo(deviceInfo);
        attempt.setCreatedAt(attemptedAt);
        loginAttemptRepository.save(attempt);
    }

    private void writeAudit(
            User employee,
            User actor,
            Long attendanceId,
            Long permissionId,
            String action,
            String detailsJson,
            String ipAddress
    ) {
        AttendanceAuditLog entry = new AttendanceAuditLog();
        entry.setEmployee(employee);
        entry.setActorUser(actor);
        entry.setAttendanceId(attendanceId);
        entry.setPermissionId(permissionId);
        entry.setAction(action);
        entry.setDetailsJson(detailsJson);
        entry.setIpAddress(trimToLength(ipAddress, 64));
        entry.setCreatedAt(attendanceClock.instant());
        auditLogRepository.save(entry);
    }

    private boolean requiresStrictEmployeeCutoff(User user) {
        if (user == null || user.getRoles() == null) {
            return false;
        }
        boolean hasEmployeeRole = user.getRoles().stream()
                .anyMatch(r -> r.getCode() == RoleCode.EMPLOYEE);
        if (!hasEmployeeRole) {
            return false;
        }
        boolean hasUnrestrictedRole = user.getRoles().stream()
                .anyMatch(r -> r.getCode() != RoleCode.EMPLOYEE);
        return !hasUnrestrictedRole;
    }

    private User requireAdminActorNotSelf(Long targetEmployeeId, String selfMessage) {
        if (!SecurityUtils.isCompanyAdmin() && !SecurityUtils.hasAuthority("attendance:manage")) {
            throw new ForbiddenException("Only Admin can manage late login permissions.");
        }
        User actor = resolveCurrentUser();
        if (actor == null) {
            throw new ForbiddenException("Authenticated admin user required.");
        }
        if (actor.getId().equals(targetEmployeeId)) {
            throw new ForbiddenException(selfMessage);
        }
        return actor;
    }

    private User resolveCurrentUser() {
        return SecurityUtils.getCurrentUser()
                .flatMap(details -> userRepository.findByIdAndDeletedAtIsNull(details.getId()))
                .orElse(null);
    }

    private OfficeAttendancePolicy getOrCreateDefaultPolicy() {
        return policyRepository.findById(POLICY_ID).orElseGet(() -> {
            OfficeAttendancePolicy policy = new OfficeAttendancePolicy();
            policy.setId(POLICY_ID);
            return policyRepository.save(policy);
        });
    }

    private LocalDate currentAttendanceDate() {
        OfficeAttendancePolicy policy = getOrCreateDefaultPolicy();
        ZoneId zoneId = resolveZone(policy.getTimezone());
        return ZonedDateTime.ofInstant(attendanceClock.instant(), zoneId).toLocalDate();
    }

    private ZoneId resolveZone(String tz) {
        try {
            return (tz != null && !tz.isBlank()) ? ZoneId.of(tz.trim()) : DEFAULT_ZONE;
        } catch (Exception ex) {
            return DEFAULT_ZONE;
        }
    }

    private Set<DayOfWeek> parseWorkingDays(String csvValue) {
        if (csvValue == null || csvValue.isBlank()) {
            return Set.of(DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY,
                    DayOfWeek.THURSDAY, DayOfWeek.FRIDAY);
        }
        return Arrays.stream(csvValue.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .map(s -> {
                    try {
                        return DayOfWeek.valueOf(s.toUpperCase(Locale.ROOT));
                    } catch (IllegalArgumentException ex) {
                        return null;
                    }
                })
                .filter(d -> d != null)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private Set<LocalDate> parseHolidays(String csvValue) {
        if (csvValue == null || csvValue.isBlank()) {
            return Set.of();
        }
        return Arrays.stream(csvValue.split(","))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .map(s -> {
                    try {
                        return LocalDate.parse(s);
                    } catch (Exception ex) {
                        return null;
                    }
                })
                .filter(d -> d != null)
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }

    private String resolveEmployeeCode(Long userId) {
        return employeeProfileRepository.findByUserId(userId)
                .map(EmployeeProfile::getEmployeeCode)
                .orElse("EMP-" + userId);
    }

    private Map<Long, String> loadEmployeeCodeMap() {
        return employeeProfileRepository.findAll().stream()
                .collect(Collectors.toMap(
                        p -> p.getUser().getId(),
                        EmployeeProfile::getEmployeeCode,
                        (a, b) -> a
                ));
    }

    private AdminAttendanceMonitoringDto toAttendanceDto(AttendanceRecord r, Map<Long, String> codeMap) {
        Long empId = r.getUser().getId();
        Long minutes = r.getWorkingMinutes();
        if (minutes == null && r.getCheckInAt() != null && r.getCheckOutAt() != null) {
            minutes = Math.max(0L, Duration.between(r.getCheckInAt(), r.getCheckOutAt()).toMinutes());
        }
        String durationLabel = formatDurationLabel(minutes, r.getCheckInAt() != null && r.getCheckOutAt() == null);
        return new AdminAttendanceMonitoringDto(
                r.getId(),
                empId,
                codeMap.getOrDefault(empId, "EMP-" + empId),
                r.getUser().getFullName(),
                r.getUser().getEmail(),
                r.getUser().getDepartment(),
                r.getWorkDate(),
                r.getCheckInAt(),
                r.getCheckOutAt(),
                r.getStatus().name(),
                minutes,
                durationLabel,
                r.getLatePermissionId(),
                r.getCheckInIp()
        );
    }

    private LoginAttemptDto toAttemptDto(EmployeeLoginAttempt a) {
        return new LoginAttemptDto(
                a.getId(),
                a.getUser().getId(),
                a.getEmployeeCode() != null ? a.getEmployeeCode() : "EMP-" + a.getUser().getId(),
                a.getUser().getFullName(),
                a.getEmail(),
                a.getAttemptedAt(),
                a.getAttendanceDate(),
                a.getOutcome().name(),
                a.getRejectionReason(),
                a.getLatePermissionId(),
                a.getIpAddress(),
                a.getDeviceInfo()
        );
    }

    private LateLoginPermissionDto toPermissionDto(EmployeeLateLoginPermission p, Map<Long, String> codeMap) {
        Long empId = p.getEmployee().getId();
        return new LateLoginPermissionDto(
                p.getId(),
                empId,
                codeMap.getOrDefault(empId, "EMP-" + empId),
                p.getEmployee().getFullName(),
                p.getEmployee().getEmail(),
                p.getEmployee().getDepartment(),
                p.getAttendanceDate(),
                p.getApprovalStatus().name(),
                p.getRequestedLoginAt(),
                p.getApprovedByAdmin() != null ? p.getApprovedByAdmin().getId() : null,
                p.getApprovedByAdmin() != null ? p.getApprovedByAdmin().getFullName() : null,
                p.getApprovalReason(),
                p.getApprovedAt(),
                p.getExpiresAt(),
                p.getRevokedAt(),
                p.getRevokedByAdmin() != null ? p.getRevokedByAdmin().getId() : null,
                p.getRevokedByAdmin() != null ? p.getRevokedByAdmin().getFullName() : null,
                p.getRevokedReason(),
                p.getUsedAt(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }

    private OfficeAttendancePolicyDto toPolicyDto(OfficeAttendancePolicy policy) {
        return new OfficeAttendancePolicyDto(
                policy.getOfficeStartTime(),
                policy.getStrictCutoffTime(),
                policy.getLateStartsTime(),
                policy.getOfficeEndTime(),
                policy.getTimezone(),
                List.copyOf(parseWorkingDays(policy.getWorkingDaysCsv()).stream().map(DayOfWeek::name).toList()),
                List.copyOf(parseHolidays(policy.getHolidaysCsv()).stream().map(LocalDate::toString).toList()),
                policy.getUpdatedAt()
        );
    }

    private LoginAttemptOutcome parseAttemptOutcome(String raw) {
        if (raw == null || raw.isBlank() || "ALL".equalsIgnoreCase(raw)) return null;
        try {
            return LoginAttemptOutcome.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("INVALID_ATTEMPT_OUTCOME", "Invalid login attempt outcome: " + raw);
        }
    }

    private LateLoginApprovalStatus parseApprovalStatus(String raw) {
        if (raw == null || raw.isBlank() || "ALL".equalsIgnoreCase(raw)) return null;
        try {
            return LateLoginApprovalStatus.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("INVALID_APPROVAL_STATUS", "Invalid approval status: " + raw);
        }
    }

    private String formatDurationLabel(Long minutes, boolean activeOpen) {
        if (minutes == null) {
            return activeOpen ? "In Progress" : "—";
        }
        long hrs = minutes / 60;
        long mins = minutes % 60;
        return hrs + "h " + mins + "m";
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String trimmed = val.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String trimToLength(String val, int maxLen) {
        String clean = trimToNull(val);
        if (clean == null) return null;
        return clean.length() > maxLen ? clean.substring(0, maxLen) : clean;
    }

    private String csv(String val) {
        if (val == null) return "";
        String escaped = val.replace("\"", "\"\"");
        return "\"" + escaped + "\"";
    }
}
