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
}
