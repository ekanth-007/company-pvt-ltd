package com.friendship;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.AuditLogRepository;
import com.friendship.repository.ContactRepository;
import com.friendship.repository.CrmActivityRepository;
import com.friendship.repository.EnquiryRepository;
import com.friendship.repository.LeadRepository;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OpportunityStageHistoryRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.AuthRateLimitFilter;
import java.util.HashSet;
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
class Phase3PublicAndCrmTest {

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
    private CrmActivityRepository activityRepository;

    @Autowired
    private OpportunityStageHistoryRepository stageHistoryRepository;

    @Autowired
    private OpportunityRepository opportunityRepository;

    @Autowired
    private EnquiryRepository enquiryRepository;

    @Autowired
    private LeadRepository leadRepository;

    @Autowired
    private ContactRepository contactRepository;

    @Autowired
    private OrganizationRepository organizationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthRateLimitFilter authRateLimitFilter;

    @BeforeEach
    void setUp() {
        authRateLimitFilter.clearAllBuckets();
        activityRepository.deleteAll();
        stageHistoryRepository.deleteAll();
        opportunityRepository.deleteAll();
        enquiryRepository.deleteAll();
        leadRepository.deleteAll();
        contactRepository.deleteAll();
        organizationRepository.deleteAll();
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

    private String signInAndGetToken(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/sign-in")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "SecretPass#123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .get("accessToken").asText();
    }

    @Test
    void publicEnquiryValidatesConsentAndEnforcesRateLimit() throws Exception {
        // Missing consent -> 400 validation error with fieldErrors
        mockMvc.perform(post("/api/public/enquiries")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Aarav Kulkarni",
                                "email", "aarav@sahyadri.example",
                                "company", "Sahyadri FinTech",
                                "serviceInterest", "custom-software",
                                "budgetRange", "15l-35l",
                                "timeline", "1-3-months",
                                "message", "We need a scalable client portal with Spring Boot and React.",
                                "consent", false
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.consent").isNotEmpty());

        authRateLimitFilter.clearAllBuckets();

        Map<String, Object> validPayload = Map.of(
                "name", "Aarav Kulkarni",
                "email", "aarav@sahyadri.example",
                "phone", "+91 98220 12345",
                "company", "Sahyadri FinTech",
                "serviceInterest", "custom-software",
                "budgetRange", "15l-35l",
                "timeline", "1-3-months",
                "message", "We need a scalable client portal with Spring Boot and React.",
                "consent", true
        );

        for (int i = 0; i < 10; i++) {
            mockMvc.perform(post("/api/public/enquiries")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(validPayload)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.referenceId").isNotEmpty())
                    .andExpect(jsonPath("$.status").value("NEW"));
        }

        // 11th request within 60s -> 429 rate limited
        mockMvc.perform(post("/api/public/enquiries")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validPayload)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));
    }

    @Test
    void crmRbacRestrictsNonCrmRolesAndAllowsSalesManager() throws Exception {
        createUser("sales@friendship.local", "Rohan Deshmukh", RoleCode.SALES_MANAGER);
        createUser("pm@friendship.local", "Priya Nair", RoleCode.PROJECT_MANAGER);
        createUser("dev@friendship.local", "Vikram Rao", RoleCode.DEVELOPER);
        createUser("client@friendship.local", "Ananya Verma", RoleCode.CLIENT);

        String devToken = signInAndGetToken("dev@friendship.local");
        String clientToken = signInAndGetToken("client@friendship.local");
        String pmToken = signInAndGetToken("pm@friendship.local");
        String salesToken = signInAndGetToken("sales@friendship.local");

        mockMvc.perform(get("/api/crm/enquiries")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/crm/enquiries").header("Authorization", "Bearer " + devToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/crm/enquiries").header("Authorization", "Bearer " + clientToken))
                .andExpect(status().isForbidden());

        // Project Manager has clients:read (can list orgs) but cannot read leads or write orgs
        mockMvc.perform(get("/api/crm/organizations").header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capabilities.canCreate").value(false));
        mockMvc.perform(get("/api/crm/leads").header("Authorization", "Bearer " + pmToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/crm/organizations")
                        .header("Authorization", "Bearer " + pmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Blocked Org\",\"industry\":\"IT\"}"))
                .andExpect(status().isForbidden());

        // Sales Manager can access overview and CRM endpoints
        mockMvc.perform(get("/api/crm/overview").header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.counts.enquiries").value(0));
    }

    @Test
    void fullCrmConversionPipelineAndServerTotalsWorkEndToEnd() throws Exception {
        User salesUser = createUser("sales@friendship.local", "Rohan Deshmukh", RoleCode.SALES_MANAGER);
        String salesToken = signInAndGetToken("sales@friendship.local");

        // 1. Public visitor submits enquiry
        MvcResult enqRes = mockMvc.perform(post("/api/public/enquiries")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sneha Gokhale",
                                "email", "sneha@deccan-precision.example",
                                "phone", "+91 98230 44556",
                                "company", "Deccan Precision Manufacturing",
                                "serviceInterest", "AI/ML & Automation",
                                "budgetRange", "15l-35l",
                                "timeline", "1-3-months",
                                "message", "Automating quality inspection reports across two Pune plants.",
                                "consent", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long enquiryId = objectMapper.readTree(enqRes.getResponse().getContentAsString()).get("id").asLong();

        // 2. Sales Manager triages enquiry
        mockMvc.perform(patch("/api/crm/enquiries/" + enquiryId)
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "QUALIFIED",
                                "priority", "HIGH",
                                "ownerId", salesUser.getId(),
                                "notes", "Strong architectural fit for Phase 1 automation."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.status").value("QUALIFIED"))
                .andExpect(jsonPath("$.item.priority").value("HIGH"))
                .andExpect(jsonPath("$.item.ownerName").value("Rohan Deshmukh"));

        // 3. Convert Enquiry -> Lead
        MvcResult convEnqRes = mockMvc.perform(post("/api/crm/enquiries/" + enquiryId + "/convert")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.enquiry.status").value("CONVERTED"))
                .andExpect(jsonPath("$.lead.name").value("Sneha Gokhale"))
                .andExpect(jsonPath("$.lead.company").value("Deccan Precision Manufacturing"))
                .andReturn();
        Long leadId = objectMapper.readTree(convEnqRes.getResponse().getContentAsString())
                .get("lead").get("id").asLong();

        // Duplicate enquiry conversion rejected
        mockMvc.perform(post("/api/crm/enquiries/" + enquiryId + "/convert")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("ALREADY_CONVERTED"));

        // 4. Qualify Lead
        mockMvc.perform(patch("/api/crm/leads/" + leadId)
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "QUALIFIED",
                                "priority", "URGENT",
                                "qualificationScore", 92,
                                "timeline", "Q1 2027",
                                "qualificationNotes", "Budget signed off by plant head."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.qualificationScore").value(92));

        // 5. Convert Lead -> Organization + Contact + Opportunity
        MvcResult convLeadRes = mockMvc.perform(post("/api/crm/leads/" + leadId + "/convert")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "createOpportunity", true,
                                "opportunityTitle", "Plant Telemetry & QA Automation",
                                "amount", 1850000,
                                "currency", "INR"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.lead.status").value("CONVERTED"))
                .andExpect(jsonPath("$.organization.name").value("Deccan Precision Manufacturing"))
                .andExpect(jsonPath("$.contact.email").value("sneha@deccan-precision.example"))
                .andExpect(jsonPath("$.opportunity.title").value("Plant Telemetry & QA Automation"))
                .andExpect(jsonPath("$.opportunity.stage").value("QUALIFIED"))
                .andReturn();

        JsonNode convJson = objectMapper.readTree(convLeadRes.getResponse().getContentAsString());
        Long orgId = convJson.get("organization").get("id").asLong();
        Long oppId = convJson.get("opportunity").get("id").asLong();

        // Duplicate lead conversion rejected
        mockMvc.perform(post("/api/crm/leads/" + leadId + "/convert")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("ALREADY_CONVERTED"));

        // 6. Organization detail shows related contacts & opportunities
        mockMvc.perform(get("/api/crm/organizations/" + orgId)
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.relatedContacts.length()").value(1))
                .andExpect(jsonPath("$.item.relatedOpportunities.length()").value(1));

        // 7. Move Opportunity stage and create a second USD opportunity (WON)
        mockMvc.perform(patch("/api/crm/opportunities/" + oppId)
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "stage", "PROPOSAL",
                                "note", "Shared technical proposal with plant VP."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.item.stage").value("PROPOSAL"))
                .andExpect(jsonPath("$.item.stageHistory.length()").value(2));

        mockMvc.perform(post("/api/crm/opportunities")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Security Advisory Retainer",
                                "organizationId", orgId,
                                "stage", "WON",
                                "value", 42000,
                                "currency", "USD",
                                "serviceInterest", "Cybersecurity"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.currency").value("USD"));

        // Server-computed pipeline totals grouped by currency
        mockMvc.perform(get("/api/crm/opportunities")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.summary.serverTotals.length()").value(2))
                .andExpect(jsonPath("$.summary.serverTotals[0].currency").value("INR"))
                .andExpect(jsonPath("$.summary.serverTotals[0].amount").value(1850000))
                .andExpect(jsonPath("$.summary.serverTotals[1].currency").value("USD"))
                .andExpect(jsonPath("$.summary.serverTotals[1].amount").value(42000));

        // 8. Log an activity against the Opportunity and query overview
        mockMvc.perform(post("/api/crm/activities")
                        .header("Authorization", "Bearer " + salesToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "type", "CALL",
                                "subject", "Proposal walkthrough call",
                                "summary", "Reviewed milestones and delivery cadence with Sneha.",
                                "entityType", "OPPORTUNITY",
                                "entityId", oppId
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.item.entityLabel").value("Plant Telemetry & QA Automation"));

        mockMvc.perform(get("/api/crm/activities")
                        .param("entityType", "OPPORTUNITY")
                        .param("entityId", String.valueOf(oppId))
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1));

        mockMvc.perform(get("/api/crm/overview")
                        .header("Authorization", "Bearer " + salesToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.counts.enquiries").value(1))
                .andExpect(jsonPath("$.counts.leads").value(1))
                .andExpect(jsonPath("$.counts.contacts").value(1))
                .andExpect(jsonPath("$.counts.organizations").value(1))
                .andExpect(jsonPath("$.counts.opportunities").value(2))
                .andExpect(jsonPath("$.recentActivities.length()").value(3));

        assertThat(auditLogRepository.findAll()).isNotEmpty();
    }
}
