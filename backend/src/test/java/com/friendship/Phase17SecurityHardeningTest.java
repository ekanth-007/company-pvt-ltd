package com.friendship;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.Organization;
import com.friendship.entity.Project;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.modules.finance.entity.FinancialAttachment;
import com.friendship.modules.finance.repository.FinancialAttachmentRepository;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import jakarta.servlet.http.Cookie;
import java.time.Instant;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase17SecurityHardeningTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private OrganizationRepository organizationRepository;
    @Autowired private ProjectRepository projectRepository;
    @Autowired private FinancialAttachmentRepository financeAttachmentRepository;
    @Autowired private RefreshTokenRepository refreshTokenRepository;
    @Autowired private AuditLogRepository auditLogRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        cleanAll();
    }

    @AfterEach
    void tearDown() {
        cleanAll();
    }

    private void cleanAll() {
        authRateLimitFilter.clearAllBuckets();
        financeAttachmentRepository.deleteAll();
        projectRepository.deleteAll();
        organizationRepository.deleteAll();
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void enforcesCookieCsrfSecurityHeadersCorsIdempotencyHeaderAndIpRateLimiting() throws Exception {
        User admin = createUser("Sec Admin", "sec.admin@friendship.local", RoleCode.ADMIN);

        MvcResult signInRes = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", admin.getEmail(),
                                "password", "StrongPass@123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"))
                .andExpect(header().exists("Permissions-Policy"))
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'self'")))
                .andReturn();

        Cookie accessCookie = signInRes.getResponse().getCookie("friendship_access");
        MvcResult meRes = mockMvc.perform(get("/api/auth/me")
                        .cookie(accessCookie))
                .andExpect(status().isOk())
                .andReturn();
        Cookie xsrfCookie = meRes.getResponse().getCookie("XSRF-TOKEN");

        // 1. Cookie-authenticated state change without X-XSRF-TOKEN must fail 403 Forbidden
        mockMvc.perform(post("/api/admin/finance/budgets")
                        .cookie(accessCookie)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        // 2. Providing matching XSRF-TOKEN cookie and X-XSRF-TOKEN header passes CSRF (reaches validation 400)
        Cookie effectiveXsrf = xsrfCookie != null ? xsrfCookie : new Cookie("XSRF-TOKEN", "test-csrf-token");
        mockMvc.perform(post("/api/admin/finance/budgets")
                        .cookie(accessCookie, effectiveXsrf)
                        .header("X-XSRF-TOKEN", effectiveXsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        // 3. CORS preflight must explicitly allow X-Idempotency-Key & Idempotency-Key
        mockMvc.perform(options("/api/v1/payments/create-order")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "Authorization, Content-Type, X-Idempotency-Key"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Headers", containsString("X-Idempotency-Key")));

        // 4. Spoofing X-Forwarded-For across requests must NOT bypass rate limiter
        String enquiryBody = objectMapper.writeValueAsString(Map.of(
                "name", "Rate Probe",
                "email", "probe@example.com",
                "message", "Testing rate limit IP spoofing protection cleanly."
        ));
        for (int i = 0; i < 10; i++) {
            mockMvc.perform(post("/api/public/enquiries")
                            .header("X-Forwarded-For", "198.51.100." + (10 + i))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(enquiryBody))
                    .andReturn();
        }
        mockMvc.perform(post("/api/public/enquiries")
                        .header("X-Forwarded-For", "203.0.113.99")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(enquiryBody))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));
    }

    @Test
    void rejectsUnsafeActiveFileUploadsAndBlocksOutOfRootFinanceAttachmentDownload() throws Exception {
        User admin = createUser("Upload Admin", "upload.admin@friendship.local", RoleCode.ADMIN);
        Organization org = new Organization();
        org.setName("Upload Sec Org");
        org.setIndustry("Tech");
        org.setStatus(OrganizationStatus.ACTIVE);
        org.setBillingEmail("upload@acme.test");
        org = organizationRepository.save(org);

        Project project = new Project();
        project.setCode("PRJ-SEC-01");
        project.setName("Upload Hardening");
        project.setOrganization(org);
        project.setStatus(ProjectStatus.ACTIVE);
        project.setOwner(admin);
        project = projectRepository.save(project);

        String adminToken = objectMapper.readTree(
                mockMvc.perform(post("/api/auth/sign-in")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(Map.of(
                                        "email", admin.getEmail(),
                                        "password", "StrongPass@123"
                                ))))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).path("accessToken").asText();

        MockMultipartFile htmlUpload = new MockMultipartFile(
                "file", "evil.html", "text/html", "<script>alert(1)</script>".getBytes());
        MockMultipartFile svgUpload = new MockMultipartFile(
                "file", "vector.svg", "image/svg+xml", "<svg onload=alert(1)/>".getBytes());

        mockMvc.perform(multipart("/api/documents/upload")
                        .file(htmlUpload)
                        .param("projectId", String.valueOf(project.getId()))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_FILE_TYPE"));

        mockMvc.perform(multipart("/api/documents/upload")
                        .file(svgUpload)
                        .param("projectId", String.valueOf(project.getId()))
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_FILE_TYPE"));

        // Out-of-root storagePath on finance attachment download must return 403 Forbidden
        FinancialAttachment tampered = new FinancialAttachment();
        tampered.setEntityType("EXPENSE");
        tampered.setEntityId(1L);
        tampered.setFileName("secret.txt");
        tampered.setContentType("text/plain");
        tampered.setFileSize(10L);
        tampered.setStoragePath("C:/Windows/System32/drivers/etc/hosts");
        tampered.setUploadedBy(admin);
        tampered.setCreatedAt(Instant.now());
        tampered = financeAttachmentRepository.save(tampered);

        mockMvc.perform(get("/api/admin/finance/attachments/{id}/download", tampered.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // 7. Per-account brute-force lockout triggers after 8 consecutive failed sign-ins
        User victim = createUser("Brute Target", "brute.target@friendship.local", RoleCode.CLIENT);
        String wrongLogin = objectMapper.writeValueAsString(Map.of(
                "email", victim.getEmail(),
                "password", "WrongPassword#99"
        ));
        for (int i = 0; i < 8; i++) {
            mockMvc.perform(post("/api/auth/sign-in")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(wrongLogin))
                    .andExpect(status().isUnauthorized());
        }
        // Even with the RIGHT password, locked account rejects while cooldown window is active
        mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", victim.getEmail(),
                                "password", "StrongPass@123"
                        ))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value(containsString("Too many failed sign-in attempts")));
    }

    private User createUser(String fullName, String email, RoleCode roleCode) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User u = new User();
        u.setFullName(fullName);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode("StrongPass@123"));
        u.setStatus(UserStatus.ACTIVE);
        u.setRoles(new HashSet<>(Set.of(role)));
        return userRepository.save(u);
    }
}
