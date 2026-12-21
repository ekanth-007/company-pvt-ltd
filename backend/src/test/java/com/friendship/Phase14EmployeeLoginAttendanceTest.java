package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.config.AttendanceClockConfig.SwitchableClock;
import com.friendship.entity.AttendanceRecord;
import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.OfficeAttendancePolicy;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.AttendanceStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AttendanceAuditLogRepository;
import com.friendship.repository.AttendanceRecordRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.EmployeeLateLoginPermissionRepository;
import com.friendship.repository.EmployeeLoginAttemptRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.OfficeAttendancePolicyRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.HashSet;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase14EmployeeLoginAttendanceTest {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final String LATE_DENIAL_MSG =
            "Your login has been denied because the permitted login time of 10:00 AM has passed. Please contact your Admin for late login approval.";

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private SwitchableClock attendanceClock;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private EmployeeProfileRepository employeeProfileRepository;
    @Autowired private AttendanceRecordRepository attendanceRepository;
    @Autowired private EmployeeLateLoginPermissionRepository permissionRepository;
    @Autowired private EmployeeLoginAttemptRepository loginAttemptRepository;
    @Autowired private AttendanceAuditLogRepository attendanceAuditLogRepository;
    @Autowired private OfficeAttendancePolicyRepository policyRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        attendanceAuditLogRepository.deleteAll();
        loginAttemptRepository.deleteAll();
        attendanceRepository.deleteAll();
        permissionRepository.deleteAll();
        notificationRepository.deleteAll();
        employeeProfileRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();

        OfficeAttendancePolicy policy = policyRepository.findById(1L).orElseGet(OfficeAttendancePolicy::new);
        policy.setId(1L);
        policy.setTimezone("Asia/Kolkata");
        policy.setWorkingDaysCsv("MONDAY,TUESDAY,WEDNESDAY,THURSDAY,FRIDAY");
        policy.setHolidaysCsv("");
        policyRepository.save(policy);

        setIstTime(2026, 12, 17, 9, 30, 0); // Thursday 09:30 IST
    }

    @AfterEach
    void resetClock() {
        setIstTime(2026, 12, 17, 9, 30, 0);
    }

    private void setIstTime(int year, int month, int day, int hour, int minute, int second) {
        Instant instant = ZonedDateTime.of(year, month, day, hour, minute, second, 0, IST).toInstant();
        attendanceClock.useFixedInstant(instant, IST);
    }

    private User createUser(String email, String fullName, RoleCode roleCode, String empCode) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode("SecretPass#123"));
        user.setFullName(fullName);
        user.setStatus(UserStatus.ACTIVE);
        user.setRoles(new HashSet<>(Set.of(role)));
        User saved = userRepository.save(user);
        if (empCode != null) {
            EmployeeProfile profile = new EmployeeProfile();
            profile.setUser(saved);
            profile.setEmployeeCode(empCode);
            profile.setDesignation("Software Engineer");
            profile.setDepartment("Engineering");
            employeeProfileRepository.save(profile);
        }
        return saved;
    }

    private MvcResult attemptSignIn(String email) throws Exception {
        return mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "SecretPass#123"
                        ))))
                .andReturn();
    }

    private String signInToken(String email) throws Exception {
        MvcResult result = attemptSignIn(email);
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("accessToken").asText();
    }

    @Test
    void scenarios1To5_cutoffBoundaryAt1000And1001() throws Exception {
        User emp900 = createUser("emp900@friendship.local", "Emp Nine", RoleCode.EMPLOYEE, "EMP-900");
        User emp959 = createUser("emp959@friendship.local", "Emp Nine59", RoleCode.EMPLOYEE, "EMP-959");
        User emp1000 = createUser("emp1000@friendship.local", "Emp Ten", RoleCode.EMPLOYEE, "EMP-1000");
        User emp1001 = createUser("emp1001@friendship.local", "Emp Late1", RoleCode.EMPLOYEE, "EMP-1001");
        User emp1030 = createUser("emp1030@friendship.local", "Emp Late30", RoleCode.EMPLOYEE, "EMP-1030");

        LocalDate workDate = LocalDate.of(2026, 12, 17);

        // 1. 09:00 AM -> PRESENT
        setIstTime(2026, 12, 17, 9, 0, 0);
        assertThat(signInToken("emp900@friendship.local")).isNotBlank();
        assertThat(attendanceRepository.findByUserIdAndWorkDate(emp900.getId(), workDate))
                .get().extracting(AttendanceRecord::getStatus).isEqualTo(AttendanceStatus.PRESENT);

        // 2. 09:59 AM -> PRESENT
        setIstTime(2026, 12, 17, 9, 59, 0);
        assertThat(signInToken("emp959@friendship.local")).isNotBlank();
        assertThat(attendanceRepository.findByUserIdAndWorkDate(emp959.getId(), workDate))
                .get().extracting(AttendanceRecord::getStatus).isEqualTo(AttendanceStatus.PRESENT);

        // 3. Exactly 10:00 AM -> PRESENT
        setIstTime(2026, 12, 17, 10, 0, 0);
        assertThat(signInToken("emp1000@friendship.local")).isNotBlank();
        assertThat(attendanceRepository.findByUserIdAndWorkDate(emp1000.getId(), workDate))
                .get().extracting(AttendanceRecord::getStatus).isEqualTo(AttendanceStatus.PRESENT);

        // 4. 10:01 AM without approval -> DENIED + no JWT + no attendance + attempt/pending saved
        setIstTime(2026, 12, 17, 10, 1, 0);
        MvcResult res1001 = attemptSignIn("emp1001@friendship.local");
        assertThat(res1001.getResponse().getStatus()).isEqualTo(403);
        JsonNode err1001 = objectMapper.readTree(res1001.getResponse().getContentAsString());
        assertThat(err1001.path("code").asText()).isEqualTo("LATE_LOGIN");
        assertThat(err1001.path("message").asText()).isEqualTo(LATE_DENIAL_MSG);
        assertThat(err1001.has("accessToken")).isFalse();
        assertThat(res1001.getResponse().getHeader("Set-Cookie")).isNull();
        assertThat(attendanceRepository.findByUserIdAndWorkDate(emp1001.getId(), workDate)).isEmpty();
        assertThat(loginAttemptRepository.findTop30ByUserIdOrderByAttemptedAtDesc(emp1001.getId())).hasSize(1);

        // 5. 10:30 AM without approval -> DENIED
        setIstTime(2026, 12, 17, 10, 30, 0);
        MvcResult res1030 = attemptSignIn("emp1030@friendship.local");
        assertThat(res1030.getResponse().getStatus()).isEqualTo(403);
        assertThat(attendanceRepository.findByUserIdAndWorkDate(emp1030.getId(), workDate)).isEmpty();
    }

    @Test
    void scenarios6To9_approvalRevocationExpiryAndDateMismatch() throws Exception {
        User admin = createUser("admin.att@friendship.local", "Admin One", RoleCode.ADMIN, null);
        User emp = createUser("emp.late@friendship.local", "Late Employee", RoleCode.EMPLOYEE, "EMP-LATE");
        LocalDate today = LocalDate.of(2026, 12, 17);

        String adminToken = signInToken(admin.getEmail());

        // Employee denied at 11:00 AM initially
        setIstTime(2026, 12, 17, 11, 0, 0);
        assertThat(attemptSignIn(emp.getEmail()).getResponse().getStatus()).isEqualTo(403);

        // 9. Approval for a DIFFERENT date does not authorize today
        mockMvc.perform(post("/api/admin/attendance/late-approval/{employeeId}", emp.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "attendanceDate", "2026-12-18",
                                "reason", "Tomorrow allowance only"
                        ))))
                .andExpect(status().isOk());
        assertThat(attemptSignIn(emp.getEmail()).getResponse().getStatus()).isEqualTo(403);

        // 8. Expired approval does not authorize login
        Instant pastExpiry = ZonedDateTime.of(2026, 12, 17, 10, 50, 0, 0, IST).toInstant();
        mockMvc.perform(post("/api/admin/attendance/late-approval/{employeeId}", emp.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "attendanceDate", today.toString(),
                                "reason", "Expired window",
                                "expiresAt", pastExpiry.toString()
                        ))))
                .andExpect(status().isUnprocessableEntity());

        // Approve cleanly then advance clock past expiry
        Instant shortExpiry = ZonedDateTime.of(2026, 12, 17, 11, 15, 0, 0, IST).toInstant();
        MvcResult approvedRes = mockMvc.perform(post("/api/admin/attendance/late-approval/{employeeId}", emp.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "attendanceDate", today.toString(),
                                "reason", "Doctor visit",
                                "expiresAt", shortExpiry.toString()
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        long permId = objectMapper.readTree(approvedRes.getResponse().getContentAsString()).path("id").asLong();

        setIstTime(2026, 12, 17, 11, 20, 0);
        assertThat(attemptSignIn(emp.getEmail()).getResponse().getStatus()).isEqualTo(403);

        // 7. Revoked approval blocks login
        MvcResult revocableRes = mockMvc.perform(post("/api/admin/attendance/late-approval/{employeeId}", emp.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "attendanceDate", today.toString(),
                                "reason", "Client errand"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        long revocableId = objectMapper.readTree(revocableRes.getResponse().getContentAsString()).path("id").asLong();
        mockMvc.perform(post("/api/admin/attendance/revoke-permission/{permissionId}", revocableId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Revoked for audit"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvalStatus").value("REVOKED"));
        assertThat(attemptSignIn(emp.getEmail()).getResponse().getStatus()).isEqualTo(403);

        // 6. Fresh valid Admin approval -> employee logs in -> LATE attendance
        User emp2 = createUser("emp.late2@friendship.local", "Approved Late Emp", RoleCode.EMPLOYEE, "EMP-LATE2");
        assertThat(attemptSignIn(emp2.getEmail()).getResponse().getStatus()).isEqualTo(403);
        mockMvc.perform(post("/api/admin/attendance/late-approval/{employeeId}", emp2.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "attendanceDate", today.toString(),
                                "reason", "Approved morning transit delay"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvalStatus").value("APPROVED"));

        String emp2Token = signInToken(emp2.getEmail());
        assertThat(emp2Token).isNotBlank();
        AttendanceRecord rec = attendanceRepository.findByUserIdAndWorkDate(emp2.getId(), today).orElseThrow();
        assertThat(rec.getStatus()).isEqualTo(AttendanceStatus.LATE);
        assertThat(rec.getCheckInAt()).isNotNull();
        assertThat(permId).isPositive();
    }

    @Test
    void scenarios10To13_otherRolesAreUnrestrictedAt1100() throws Exception {
        createUser("super.att@friendship.local", "Super Admin", RoleCode.SUPER_ADMIN, null);
        createUser("admin.unr@friendship.local", "Admin", RoleCode.ADMIN, null);
        createUser("pm.unr@friendship.local", "Project Manager", RoleCode.PROJECT_MANAGER, null);
        createUser("client.unr@friendship.local", "Client", RoleCode.CLIENT, null);

        setIstTime(2026, 12, 17, 11, 0, 0);
        assertThat(signInToken("super.att@friendship.local")).isNotBlank();
        assertThat(signInToken("admin.unr@friendship.local")).isNotBlank();
        assertThat(signInToken("pm.unr@friendship.local")).isNotBlank();
        assertThat(signInToken("client.unr@friendship.local")).isNotBlank();
    }

    @Test
    void scenarios14To20_securityConcurrencyCheckoutWeekendsHolidaysAndPolicy() throws Exception {
        User admin = createUser("admin.sec@friendship.local", "Admin Sec", RoleCode.ADMIN, null);
        User empA = createUser("emp.a@friendship.local", "Employee A", RoleCode.EMPLOYEE, "EMP-A");
        User empB = createUser("emp.b@friendship.local", "Employee B", RoleCode.EMPLOYEE, "EMP-B");

        String adminToken = signInToken(admin.getEmail());

        // 20. Direct unauthenticated API access -> 401
        mockMvc.perform(get("/api/admin/attendance/summary")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/employee/attendance/today")).andExpect(status().isUnauthorized());

        // 16 & 17. Simultaneous + duplicate login attempts before cutoff -> ONE attendance record, original checkIn preserved
        setIstTime(2026, 12, 17, 9, 15, 0);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        Callable<Integer> loginCall = () -> {
            ready.countDown();
            start.await();
            return attemptSignIn(empA.getEmail()).getResponse().getStatus();
        };
        Future<Integer> f1 = pool.submit(loginCall);
        Future<Integer> f2 = pool.submit(loginCall);
        ready.await();
        start.countDown();
        assertThat(f1.get()).isEqualTo(200);
        assertThat(f2.get()).isEqualTo(200);
        pool.shutdown();

        LocalDate today = LocalDate.of(2026, 12, 17);
        AttendanceRecord firstRecord = attendanceRepository.findByUserIdAndWorkDate(empA.getId(), today).orElseThrow();
        Instant originalCheckIn = firstRecord.getCheckInAt();

        // Duplicate login at 09:45 AM does NOT overwrite checkInAt
        setIstTime(2026, 12, 17, 9, 45, 0);
        String empAToken = signInToken(empA.getEmail());
        AttendanceRecord afterSecondLogin = attendanceRepository.findByUserIdAndWorkDate(empA.getId(), today).orElseThrow();
        assertThat(afterSecondLogin.getId()).isEqualTo(firstRecord.getId());
        assertThat(afterSecondLogin.getCheckInAt()).isEqualTo(originalCheckIn);

        // Employee Check-out calculates working duration
        setIstTime(2026, 12, 17, 17, 0, 0);
        mockMvc.perform(post("/api/employee/attendance/check-out")
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.currentStatus").value("CHECKED_OUT"))
                .andExpect(jsonPath("$.items[0].workingMinutes").value(465));

        // 14 & 15 & 20. Employee cannot self-approve, access another employee's attendance, or call admin endpoints
        mockMvc.perform(post("/api/admin/attendance/late-approval/{employeeId}", empA.getId())
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/admin/attendance/late-approval/{employeeId}", admin.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/attendance/employee/{employeeId}", empB.getId())
                        .header("Authorization", "Bearer " + empAToken))
                .andExpect(status().isForbidden());

        // 19. Timezone & working days validation
        mockMvc.perform(put("/api/admin/attendance/policy")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "timezone", "Invalid/Zone_XYZ",
                                "workingDays", List.of("MONDAY")
                        ))))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(put("/api/admin/attendance/policy")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "timezone", "Asia/Kolkata",
                                "workingDays", List.of("MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"),
                                "holidays", List.of("2026-12-25")
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.timezone").value("Asia/Kolkata"));

        // 18. Weekend handling (Sunday 2026-12-20): workingDay=false, absentToday=0
        setIstTime(2026, 12, 20, 11, 0, 0);
        mockMvc.perform(get("/api/admin/attendance/summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workingDay").value(false))
                .andExpect(jsonPath("$.absentToday").value(0));

        // 18. Holiday handling (2026-12-25): unapproved login rejected with HOLIDAY
        setIstTime(2026, 12, 25, 9, 15, 0);
        MvcResult holidayDeny = attemptSignIn(empB.getEmail());
        assertThat(holidayDeny.getResponse().getStatus()).isEqualTo(403);
        assertThat(objectMapper.readTree(holidayDeny.getResponse().getContentAsString()).path("code").asText())
                .isEqualTo("HOLIDAY");

        // Admin CSV export returns CSV payload
        mockMvc.perform(get("/api/admin/attendance/export")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("employee-attendance.csv")))
                .andExpect(content().string(containsString("Employee ID,Employee Name")));
    }
}
