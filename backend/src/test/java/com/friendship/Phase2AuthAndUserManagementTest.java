package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.PasswordResetToken;
import com.friendship.entity.RefreshToken;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.PasswordResetTokenRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import com.friendship.util.HashUtils;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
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
class Phase2AuthAndUserManagementTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    @Autowired
    private EmployeeProfileRepository employeeProfileRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthRateLimitFilter authRateLimitFilter;

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        passwordResetTokenRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        employeeProfileRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    private User createUser(String email, String rawPassword, RoleCode roleCode, UserStatus status) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setFullName(roleCode.name() + " User");
        user.setDepartment("Engineering");
        user.setJobTitle("Specialist");
        user.setStatus(status);
        user.setRoles(new HashSet<>(Set.of(role)));
        return userRepository.save(user);
    }

    private MvcResult performSignIn(String email, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password
                        ))))
                .andReturn();
    }

    @Test
    void registerCreatesClientUserAndRejectsDuplicates() throws Exception {
        Map<String, Object> body = Map.of(
                "name", "Ananya Verma",
                "email", "Ananya.Verma@Client.Example",
                "password", "StrongPass#123",
                "phone", "+91 98220 00102"
        );

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("ananya.verma@client.example"))
                .andExpect(jsonPath("$.role").value("CLIENT"))
                .andExpect(jsonPath("$.isDevMock").value(false));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_RESOURCE"));
    }

    @Test
    void signInIssuesHttpOnlyCookiesAndSupportsMeAndProfile() throws Exception {
        createUser("admin@friendship.local", "AdminPass#123", RoleCode.ADMIN, UserStatus.ACTIVE);

        // Wrong password persists AUTH_SIGN_IN_FAILED audit entry despite 401
        mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@friendship.local",
                                "password", "WrongPass#123"
                        ))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

        assertThat(auditLogRepository.findAll())
                .anyMatch(a -> "AUTH_SIGN_IN_FAILED".equals(a.getAction()));

        MvcResult signInResult = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@friendship.local",
                                "password", "AdminPass#123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("admin@friendship.local"))
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andExpect(jsonPath("$.user.organizationName").value("Friendship"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        Cookie accessCookie = signInResult.getResponse().getCookie("friendship_access");
        Cookie refreshCookie = signInResult.getResponse().getCookie("friendship_refresh");
        assertThat(accessCookie).isNotNull();
        assertThat(accessCookie.isHttpOnly()).isTrue();
        assertThat(refreshCookie).isNotNull();
        assertThat(refreshCookie.isHttpOnly()).isTrue();

        // /api/auth/me works via HttpOnly cookie
        mockMvc.perform(get("/api/auth/me").cookie(accessCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@friendship.local"))
                .andExpect(jsonPath("$.permissions").isArray());

        // Profile GET + PUT via Bearer token
        JsonNode json = objectMapper.readTree(signInResult.getResponse().getContentAsString());
        String accessToken = json.get("accessToken").asText();

        mockMvc.perform(get("/api/auth/profile")
                        .header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@friendship.local"))
                .andExpect(jsonPath("$.preferences.notifyNewEnquiries").value(true));

        mockMvc.perform(put("/api/auth/profile")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Meera Deshmukh",
                                "phone", "+91 98220 99999",
                                "department", "Operations",
                                "jobTitle", "Operations Admin",
                                "timezone", "Asia/Kolkata",
                                "preferences", Map.of("notifyDailyDigest", true, "notifyNewEnquiries", false)
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Meera Deshmukh"))
                .andExpect(jsonPath("$.preferences.notifyDailyDigest").value(true))
                .andExpect(jsonPath("$.preferences.notifyNewEnquiries").value(false));
    }

    @Test
    void expiredJwtReturnsSessionExpiredCodeAndHeader() throws Exception {
        User user = createUser("emp@friendship.local", "EmpPass#123", RoleCode.EMPLOYEE, UserStatus.ACTIVE);

        Instant past = Instant.now().minusSeconds(120);
        String expiredJwt = Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("roles", List.of("EMPLOYEE"))
                .issuedAt(Date.from(past.minusSeconds(60)))
                .expiration(Date.from(past))
                .signWith(Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8)))
                .compact();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + expiredJwt))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("X-Session-Expired", "true"))
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));
    }

    @Test
    void refreshRotatesTokensAndReuseRevokesEntireFamily() throws Exception {
        createUser("pm@friendship.local", "PmPass#123", RoleCode.PROJECT_MANAGER, UserStatus.ACTIVE);

        MvcResult signInResult = performSignIn("pm@friendship.local", "PmPass#123");
        assertThat(signInResult.getResponse().getStatus()).isEqualTo(200);
        Cookie initialRefreshCookie = signInResult.getResponse().getCookie("friendship_refresh");
        assertThat(initialRefreshCookie).isNotNull();

        // First refresh rotates token
        MvcResult refreshResult = mockMvc.perform(post("/api/auth/refresh")
                        .cookie(initialRefreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn();

        Cookie rotatedRefreshCookie = refreshResult.getResponse().getCookie("friendship_refresh");
        assertThat(rotatedRefreshCookie).isNotNull();
        assertThat(rotatedRefreshCookie.getValue()).isNotEqualTo(initialRefreshCookie.getValue());

        // Reusing the OLD refresh token must fail AND revoke the entire family
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(initialRefreshCookie))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("X-Session-Expired", "true"))
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));

        // Even the newly rotated token is now revoked because family was compromised
        mockMvc.perform(post("/api/auth/refresh")
                        .cookie(rotatedRefreshCookie))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));

        assertThat(auditLogRepository.findAll())
                .anyMatch(a -> "AUTH_REFRESH_REUSE_DETECTED".equals(a.getAction()));
    }

    @Test
    void signOutWithCookieClearsCookiesAndRevokesRefreshToken() throws Exception {
        createUser("dev@friendship.local", "DevPass#123", RoleCode.DEVELOPER, UserStatus.ACTIVE);

        MvcResult signInResult = performSignIn("dev@friendship.local", "DevPass#123");
        Cookie refreshCookie = signInResult.getResponse().getCookie("friendship_refresh");
        assertThat(refreshCookie).isNotNull();

        MvcResult signOutResult = mockMvc.perform(post("/api/auth/sign-out")
                        .cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Signed out successfully."))
                .andReturn();

        Cookie clearedAccess = signOutResult.getResponse().getCookie("friendship_access");
        Cookie clearedRefresh = signOutResult.getResponse().getCookie("friendship_refresh");
        assertThat(clearedAccess).isNotNull();
        assertThat(clearedAccess.getMaxAge()).isZero();
        assertThat(clearedRefresh).isNotNull();
        assertThat(clearedRefresh.getMaxAge()).isZero();

        // Subsequent refresh with revoked cookie fails
        mockMvc.perform(post("/api/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));
    }

    @Test
    void forgotResetAndChangePasswordFlowsWorkAndRevokeSessions() throws Exception {
        User user = createUser("sales@friendship.local", "OldPass#123", RoleCode.SALES_MANAGER, UserStatus.ACTIVE);

        mockMvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "sales@friendship.local"))))
                .andExpect(status().isOk());

        // Create a known raw reset token directly to simulate email link retrieval
        String rawResetToken = "known-reset-token-123456";
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setTokenHash(HashUtils.sha256Hex(rawResetToken));
        resetToken.setExpiresAt(Instant.now().plusSeconds(600));
        passwordResetTokenRepository.save(resetToken);

        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", rawResetToken,
                                "password", "NewPass#456",
                                "confirmPassword", "NewPass#456"
                        ))))
                .andExpect(status().isOk());

        // Token cannot be reused
        mockMvc.perform(post("/api/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "token", rawResetToken,
                                "password", "AnotherPass#789",
                                "confirmPassword", "AnotherPass#789"
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_TOKEN"));

        // Sign in with new password and change password
        MvcResult signInResult = performSignIn("sales@friendship.local", "NewPass#456");
        assertThat(signInResult.getResponse().getStatus()).isEqualTo(200);
        String accessToken = objectMapper.readTree(signInResult.getResponse().getContentAsString())
                .get("accessToken").asText();
        Cookie refreshCookie = signInResult.getResponse().getCookie("friendship_refresh");

        mockMvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + accessToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "NewPass#456",
                                "newPassword", "FinalPass#789",
                                "confirmPassword", "FinalPass#789"
                        ))))
                .andExpect(status().isOk());

        // Refresh tokens were revoked on password change
        List<RefreshToken> tokens = refreshTokenRepository.findAll();
        assertThat(tokens).isNotEmpty();
        assertThat(tokens).allMatch(rt -> rt.getRevokedAt() != null);

        mockMvc.perform(post("/api/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminUserManagementRbacAndGuardsAreEnforced() throws Exception {
        User superAdmin = createUser("super@friendship.local", "SuperPass#123", RoleCode.SUPER_ADMIN, UserStatus.ACTIVE);
        createUser("admin@friendship.local", "AdminPass#123", RoleCode.ADMIN, UserStatus.ACTIVE);
        createUser("client@friendship.local", "ClientPass#123", RoleCode.CLIENT, UserStatus.ACTIVE);

        String clientToken = objectMapper.readTree(
                performSignIn("client@friendship.local", "ClientPass#123").getResponse().getContentAsString()
        ).get("accessToken").asText();

        String adminToken = objectMapper.readTree(
                performSignIn("admin@friendship.local", "AdminPass#123").getResponse().getContentAsString()
        ).get("accessToken").asText();

        String superToken = objectMapper.readTree(
                performSignIn("super@friendship.local", "SuperPass#123").getResponse().getContentAsString()
        ).get("accessToken").asText();

        // Client receives 403 Forbidden
        mockMvc.perform(get("/api/admin/users")
                        .header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        // ADMIN cannot create or modify SUPER_ADMIN (privilege escalation guard)
        mockMvc.perform(post("/api/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Rogue Super",
                                "email", "rogue@friendship.local",
                                "role", "SUPER_ADMIN",
                                "status", "ACTIVE"
                        ))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        mockMvc.perform(patch("/api/admin/users/" + superAdmin.getId() + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SUSPENDED"))))
                .andExpect(status().isForbidden());

        // ADMIN creates an EMPLOYEE user
        MvcResult createEmp = mockMvc.perform(post("/api/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sneha Patil",
                                "email", "sneha.patil@friendship.local",
                                "role", "EMPLOYEE",
                                "department", "QA & Cloud",
                                "jobTitle", "QA Engineer",
                                "status", "ACTIVE",
                                "password", "EmpPass#123"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("EMPLOYEE"))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andReturn();

        Long createdEmpId = objectMapper.readTree(createEmp.getResponse().getContentAsString()).get("id").asLong();

        // Filter & list users
        mockMvc.perform(get("/api/admin/users")
                        .param("role", "EMPLOYEE")
                        .param("search", "Sneha")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].email").value("sneha.patil@friendship.local"))
                .andExpect(jsonPath("$.capabilities.canCreate").value(true));

        // Update user via PATCH
        mockMvc.perform(patch("/api/admin/users/" + createdEmpId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sneha Patil",
                                "email", "sneha.patil@friendship.local",
                                "role", "DEVELOPER",
                                "department", "Engineering",
                                "jobTitle", "Senior QA Engineer",
                                "status", "ACTIVE"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("DEVELOPER"));

        // Employee signs in, then gets suspended -> existing JWT must be rejected immediately
        String empToken = objectMapper.readTree(
                performSignIn("sneha.patil@friendship.local", "EmpPass#123").getResponse().getContentAsString()
        ).get("accessToken").asText();

        mockMvc.perform(patch("/api/admin/users/" + createdEmpId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SUSPENDED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUSPENDED"));

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isUnauthorized());

        // SUPER_ADMIN cannot self-deactivate or deactivate last SUPER_ADMIN
        mockMvc.perform(patch("/api/admin/users/" + superAdmin.getId() + "/status")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "SUSPENDED"))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("SELF_DEACTIVATION"));

        mockMvc.perform(put("/api/admin/users/" + superAdmin.getId())
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Super Admin",
                                "email", "super@friendship.local",
                                "role", "ADMIN",
                                "status", "ACTIVE"
                        ))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("LAST_SUPER_ADMIN"));

        // Roles matrix returns all 7 roles and permission rows
        mockMvc.perform(get("/api/admin/roles")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles.length()").value(7))
                .andExpect(jsonPath("$.matrix").isArray())
                .andExpect(jsonPath("$.capabilities.canEditPermissions").value(false));
    }

    @Test
    void authRateLimiterBlocksExcessiveSignInAttempts() throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "email", "missing@friendship.local",
                "password", "wrongpass"
        ));

        for (int i = 0; i < 20; i++) {
            mockMvc.perform(post("/api/auth/sign-in")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(payload))
                    .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));
    }

    @Test
    void tabModeSupportsIndependentMultiRoleAndSameUserTabSessionsWithoutCookieCollision() throws Exception {
        User admin = createUser("admin@friendship.local", "AdminPass#123", RoleCode.ADMIN, UserStatus.ACTIVE);
        createUser("pm@friendship.local", "PmPass#123", RoleCode.PROJECT_MANAGER, UserStatus.ACTIVE);
        createUser("emp@friendship.local", "EmpPass#123", RoleCode.EMPLOYEE, UserStatus.ACTIVE);

        // Legacy cookie sign-in to simulate an existing shared browser cookie from another context
        MvcResult cookieSignIn = performSignIn("admin@friendship.local", "AdminPass#123");
        Cookie sharedAccessCookie = cookieSignIn.getResponse().getCookie("friendship_access");
        Cookie sharedRefreshCookie = cookieSignIn.getResponse().getCookie("friendship_refresh");
        assertThat(sharedAccessCookie).isNotNull();
        assertThat(sharedRefreshCookie).isNotNull();

        // Tab 1 (ADMIN) and Tab 4 (same ADMIN user), Tab 2 (PM), Tab 3 (EMPLOYEE) sign in with X-Auth-Mode: tab
        MvcResult tab1SignIn = mockMvc.perform(post("/api/auth/sign-in")
                        .header("X-Auth-Mode", "tab")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", admin.getEmail(),
                                "password", "AdminPass#123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();
        assertThat(tab1SignIn.getResponse().getCookie("friendship_access")).isNull();
        assertThat(tab1SignIn.getResponse().getCookie("friendship_refresh")).isNull();

        MvcResult tab2SignIn = mockMvc.perform(post("/api/auth/sign-in")
                        .header("X-Auth-Mode", "tab")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "pm@friendship.local",
                                "password", "PmPass#123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();

        MvcResult tab3SignIn = mockMvc.perform(post("/api/auth/sign-in")
                        .header("X-Auth-Mode", "tab")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "emp@friendship.local",
                                "password", "EmpPass#123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();

        MvcResult tab4SignIn = mockMvc.perform(post("/api/auth/sign-in")
                        .header("X-Auth-Mode", "tab")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", admin.getEmail(),
                                "password", "AdminPass#123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();

        JsonNode tab1Json = objectMapper.readTree(tab1SignIn.getResponse().getContentAsString());
        JsonNode tab2Json = objectMapper.readTree(tab2SignIn.getResponse().getContentAsString());
        JsonNode tab3Json = objectMapper.readTree(tab3SignIn.getResponse().getContentAsString());
        JsonNode tab4Json = objectMapper.readTree(tab4SignIn.getResponse().getContentAsString());

        String tab1Access = tab1Json.get("accessToken").asText();
        String tab1Refresh = tab1Json.get("refreshToken").asText();
        String tab2Access = tab2Json.get("accessToken").asText();
        String tab2Refresh = tab2Json.get("refreshToken").asText();
        String tab3Access = tab3Json.get("accessToken").asText();
        String tab4Access = tab4Json.get("accessToken").asText();
        String tab4Refresh = tab4Json.get("refreshToken").asText();

        // Unauthenticated tab with X-Auth-Mode: tab must ignore shared browser cookies
        mockMvc.perform(get("/api/auth/me")
                        .header("X-Auth-Mode", "tab")
                        .cookie(sharedAccessCookie))
                .andExpect(status().isUnauthorized());

        // Each tab resolves its own identity even when shared browser cookies belong to another user
        mockMvc.perform(get("/api/auth/me")
                        .header("X-Auth-Mode", "tab")
                        .header("Authorization", "Bearer " + tab2Access)
                        .cookie(sharedAccessCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("pm@friendship.local"))
                .andExpect(jsonPath("$.role").value("PROJECT_MANAGER"));

        mockMvc.perform(get("/api/auth/me")
                        .header("X-Auth-Mode", "tab")
                        .header("Authorization", "Bearer " + tab3Access)
                        .cookie(sharedAccessCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("emp@friendship.local"))
                .andExpect(jsonPath("$.role").value("EMPLOYEE"));

        // Refreshing Tab 2 (PM) rotates only Tab 2's family and ignores shared cookies
        MvcResult tab2RefreshRes = mockMvc.perform(post("/api/auth/refresh")
                        .header("X-Auth-Mode", "tab")
                        .cookie(sharedRefreshCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", tab2Refresh))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("pm@friendship.local"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.refreshToken").isNotEmpty())
                .andReturn();
        assertThat(tab2RefreshRes.getResponse().getCookie("friendship_access")).isNull();
        assertThat(tab2RefreshRes.getResponse().getCookie("friendship_refresh")).isNull();

        // Signing out Tab 4 (same ADMIN user as Tab 1) must NOT invalidate Tab 1 or clear cookies
        MvcResult tab4SignOutRes = mockMvc.perform(post("/api/auth/sign-out")
                        .header("X-Auth-Mode", "tab")
                        .header("Authorization", "Bearer " + tab4Access)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", tab4Refresh))))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(tab4SignOutRes.getResponse().getCookie("friendship_access")).isNull();
        assertThat(tab4SignOutRes.getResponse().getCookie("friendship_refresh")).isNull();

        // Tab 4 refresh token is revoked
        mockMvc.perform(post("/api/auth/refresh")
                        .header("X-Auth-Mode", "tab")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", tab4Refresh))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_EXPIRED"));

        // Tab 1 (same ADMIN user) remains active and can still refresh independently
        mockMvc.perform(get("/api/auth/me")
                        .header("X-Auth-Mode", "tab")
                        .header("Authorization", "Bearer " + tab1Access))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("admin@friendship.local"));

        mockMvc.perform(post("/api/auth/refresh")
                        .header("X-Auth-Mode", "tab")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("refreshToken", tab1Refresh))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("admin@friendship.local"))
                .andExpect(jsonPath("$.refreshToken").isNotEmpty());
    }

    @Test
    void generatesUniqueEmployeeIdForAllStaffRolesAndAllowsSignInWithEmployeeId() throws Exception {
        createUser("super@friendship.local", "SuperPass@123", RoleCode.SUPER_ADMIN, UserStatus.ACTIVE);
        MvcResult superLogin = performSignIn("super@friendship.local", "SuperPass@123");
        assertThat(superLogin.getResponse().getStatus()).isEqualTo(200);
        String superToken = objectMapper.readTree(superLogin.getResponse().getContentAsString())
                .get("accessToken").asText();

        List<RoleCode> staffRoles = List.of(
                RoleCode.ADMIN,
                RoleCode.SALES_MANAGER,
                RoleCode.PROJECT_MANAGER,
                RoleCode.DEVELOPER,
                RoleCode.EMPLOYEE
        );
        Set<String> issuedCodes = new HashSet<>();

        for (RoleCode role : staffRoles) {
            String email = role.name().toLowerCase() + ".staff@friendship.local";
            MvcResult createRes = mockMvc.perform(post("/api/admin/users")
                            .header("Authorization", "Bearer " + superToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "name", role.name() + " Staff",
                                    "email", email,
                                    "role", role.name(),
                                    "department", "Operations",
                                    "jobTitle", role.name(),
                                    "status", "ACTIVE",
                                    "password", "StaffPass@123"
                            ))))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.employeeCode").isNotEmpty())
                    .andReturn();

            String employeeCode = objectMapper.readTree(createRes.getResponse().getContentAsString())
                    .get("employeeCode").asText();
            assertThat(issuedCodes.add(employeeCode)).isTrue();

            // Sign in using the generated unique Employee ID (case-insensitive)
            MvcResult idSignIn = performSignIn(employeeCode.toLowerCase(), "StaffPass@123");
            assertThat(idSignIn.getResponse().getStatus()).isEqualTo(200);
            JsonNode signInJson = objectMapper.readTree(idSignIn.getResponse().getContentAsString());
            assertThat(signInJson.get("user").get("email").asText()).isEqualTo(email);
            assertThat(signInJson.get("user").get("role").asText()).isEqualTo(role.name());
            assertThat(signInJson.get("user").get("employeeCode").asText()).isEqualTo(employeeCode);

            String accessToken = signInJson.get("accessToken").asText();
            mockMvc.perform(get("/api/auth/me")
                            .header("Authorization", "Bearer " + accessToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.employeeCode").value(employeeCode));
        }

        // CLIENT accounts must not receive an Employee ID
        mockMvc.perform(post("/api/admin/users")
                        .header("Authorization", "Bearer " + superToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Client External",
                                "email", "client.ext@friendship.local",
                                "role", "CLIENT",
                                "status", "ACTIVE",
                                "password", "ClientPass@123"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.employeeCode").doesNotExist());
    }
}
