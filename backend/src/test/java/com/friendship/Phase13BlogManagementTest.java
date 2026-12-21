package com.friendship;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.BlogPostRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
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
class Phase13BlogManagementTest {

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
    private AuditLogRepository auditLogRepository;

    @Autowired
    private BlogPostRepository blogPostRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        blogPostRepository.findAll().stream()
                .filter(post -> post.getSlug().startsWith("test-") || post.getSlug().startsWith("live-observability"))
                .forEach(blogPostRepository::delete);
        refreshTokenRepository.deleteAll();
        auditLogRepository.deleteAll();
        userRepository.deleteAll();
    }

    private User createUser(String email, String fullName, RoleCode roleCode) {
        Role role = roleRepository.findByCode(roleCode).orElseThrow();
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode("SecretPass#123"));
        user.setFullName(fullName);
        user.setStatus(UserStatus.ACTIVE);
        user.setRoles(new HashSet<>(Set.of(role)));
        return userRepository.save(user);
    }

    private String signIn(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "SecretPass#123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("accessToken").asText();
    }

    @Test
    void publicEndpointsServeSeededBlogsAndEnforceAdminRbac() throws Exception {
        createUser("employee.blog@friendship.local", "Employee User", RoleCode.EMPLOYEE);
        createUser("client.blog@friendship.local", "Client User", RoleCode.CLIENT);

        mockMvc.perform(get("/api/public/blogs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(greaterThanOrEqualTo(4)))
                .andExpect(jsonPath("$.items[*].slug", hasItem("contract-first-delivery-for-react-and-spring-boot-teams")));

        mockMvc.perform(get("/api/public/blogs/contract-first-delivery-for-react-and-spring-boot-teams"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Contract-First Delivery for React and Spring Boot Teams"));

        mockMvc.perform(get("/api/public/blogs/non-existent-slug-999"))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/admin/blogs"))
                .andExpect(status().isUnauthorized());

        String employeeToken = signIn("employee.blog@friendship.local");
        String clientToken = signIn("client.blog@friendship.local");

        mockMvc.perform(get("/api/admin/blogs")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/admin/blogs")
                        .header("Authorization", "Bearer " + clientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Unauthorized Client Blog Attempt",
                                "category", "Architecture",
                                "summary", "Client users must be blocked from creating admin blog articles.",
                                "sections", List.of(Map.of(
                                        "heading", "Blocked Section",
                                        "paragraphs", List.of("Should be rejected with 403 Forbidden.")
                                ))
                        ))))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanCreateDraftPublishUpdateAndDeleteBlogPost() throws Exception {
        createUser("admin.blog@friendship.local", "Admin Publisher", RoleCode.ADMIN);
        String adminToken = signIn("admin.blog@friendship.local");

        Map<String, Object> createPayload = Map.of(
                "title", "Live Observability Patterns for Spring Boot",
                "category", "Cloud & Security",
                "readTime", "6 min read",
                "authorRole", "Friendship Platform Team",
                "summary", "A field guide to structured logs, health probes, and actionable alerts in production services.",
                "takeaways", List.of("Emit correlation IDs on every HTTP call.", "Separate liveness from dependency health."),
                "sections", List.of(Map.of(
                        "heading", "Structured Logging First",
                        "paragraphs", List.of("JSON logs let operators trace issues cleanly without grepping unstructured text.")
                )),
                "status", "DRAFT"
        );

        MvcResult createResult = mockMvc.perform(post("/api/admin/blogs")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.slug").value("live-observability-patterns-for-spring-boot"))
                .andExpect(jsonPath("$.item.status").value("DRAFT"))
                .andReturn();

        Long postId = objectMapper.readTree(createResult.getResponse().getContentAsString())
                .path("item").path("id").asLong();

        // Draft must not appear in public API
        mockMvc.perform(get("/api/public/blogs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].slug", not(hasItem("live-observability-patterns-for-spring-boot"))));

        mockMvc.perform(get("/api/public/blogs/live-observability-patterns-for-spring-boot"))
                .andExpect(status().isNotFound());

        // Publish via PATCH status
        mockMvc.perform(patch("/api/admin/blogs/{id}/status", postId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "PUBLISHED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("PUBLISHED"));

        // Now visible publicly
        mockMvc.perform(get("/api/public/blogs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].slug", hasItem("live-observability-patterns-for-spring-boot")));

        mockMvc.perform(get("/api/public/blogs/live-observability-patterns-for-spring-boot"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Live Observability Patterns for Spring Boot"))
                .andExpect(jsonPath("$.sections[0].heading").value("Structured Logging First"));

        // Update title & category via PUT
        Map<String, Object> updatePayload = Map.of(
                "title", "Updated Observability Patterns",
                "slug", "live-observability-patterns-for-spring-boot",
                "category", "Architecture",
                "readTime", "8 min read",
                "authorRole", "Friendship Architecture Team",
                "summary", "Updated guide covering distributed tracing, structured logs, and pragmatic alerting.",
                "takeaways", List.of("Trace cross-service boundaries cleanly."),
                "sections", List.of(Map.of(
                        "heading", "Correlation Across Services",
                        "paragraphs", List.of("Pass trace headers across gateway and backend services.")
                )),
                "status", "PUBLISHED"
        );

        mockMvc.perform(put("/api/admin/blogs/{id}", postId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updatePayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.title").value("Updated Observability Patterns"))
                .andExpect(jsonPath("$.item.category").value("Architecture"));

        // Delete
        mockMvc.perform(delete("/api/admin/blogs/{id}", postId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/public/blogs/live-observability-patterns-for-spring-boot"))
                .andExpect(status().isNotFound());
    }
}
