package com.friendship.service.impl;

import com.friendship.dto.request.SettingsRequests.AdminProfileUpdateRequest;
import com.friendship.dto.request.SettingsRequests.CmsSettingsUpdateRequest;
import com.friendship.dto.request.SettingsRequests.NotificationSettingsUpdateRequest;
import com.friendship.dto.request.SettingsRequests.OrganizationSettingsUpdateRequest;
import com.friendship.dto.response.SettingsResponses.AdminProfileDto;
import com.friendship.entity.CmsSetting;
import com.friendship.entity.NotificationSetting;
import com.friendship.entity.OrganizationSetting;
import com.friendship.entity.Permission;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.AuthMapper;
import com.friendship.mapper.BillingAndSettingsMapper;
import com.friendship.repository.CmsSettingRepository;
import com.friendship.repository.NotificationSettingRepository;
import com.friendship.repository.OrganizationSettingRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.SettingsAndProfileService;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SettingsAndProfileServiceImpl implements SettingsAndProfileService {

    private static final Long SINGLETON_ID = 1L;
    private static final Set<String> VALID_DIGEST_FREQUENCIES = Set.of("IMMEDIATE", "HOURLY", "DAILY", "WEEKLY");

    private final OrganizationSettingRepository orgSettingRepository;
    private final NotificationSettingRepository notificationSettingRepository;
    private final CmsSettingRepository cmsSettingRepository;
    private final UserRepository userRepository;
    private final BillingAndSettingsMapper mapper;
    private final AuthMapper authMapper;
    private final CrmLookupHelper helper;

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getOrganizationSettings() {
        OrganizationSetting setting = orgSettingRepository.findById(SINGLETON_ID)
                .orElseGet(this::defaultOrganizationSetting);
        return Map.of(
                "item", mapper.toOrganizationSettingsDto(setting),
                "capabilities", Map.of("canEdit", SecurityUtils.hasAuthority("*") || SecurityUtils.hasAuthority("settings:write"))
        );
    }

    @Override
    @Transactional
    public Map<String, Object> updateOrganizationSettings(OrganizationSettingsUpdateRequest request, String ipAddress) {
        OrganizationSetting setting = orgSettingRepository.findById(SINGLETON_ID)
                .orElseGet(this::defaultOrganizationSetting);
        setting.setCompanyName(request.companyName().trim());
        setting.setLegalName(helper.firstNonBlank(request.legalName(), request.companyName().trim()));
        setting.setSupportEmail(request.supportEmail().trim());
        setting.setSupportPhone(helper.trimToNull(request.supportPhone()));
        String websiteUrl = helper.trimToNull(request.websiteUrl());
        if (websiteUrl != null && !websiteUrl.matches("(?i)^https?://.+")) {
            throw new BusinessRuleException("INVALID_WEBSITE_URL", "Website URL must start with http:// or https://.");
        }
        setting.setWebsiteUrl(websiteUrl);
        setting.setDefaultTimezone(request.defaultTimezone().trim());
        String currency = request.defaultCurrency().trim().toUpperCase();
        if (currency.length() != 3) {
            throw new BusinessRuleException("INVALID_CURRENCY", "Currency must be a 3-letter ISO code.");
        }
        setting.setDefaultCurrency(currency);
        setting.setGstOrTaxId(helper.trimToNull(request.gstOrTaxId()));
        setting.setBusinessAddress(helper.trimToNull(request.businessAddress()));
        setting.setPaymentBeneficiaryName(helper.trimToNull(request.paymentBeneficiaryName()));
        setting.setPaymentBankName(helper.trimToNull(request.paymentBankName()));
        setting.setPaymentAccountNumber(helper.trimToNull(request.paymentAccountNumber()));
        setting.setPaymentIfscCode(helper.trimToNull(request.paymentIfscCode()));
        setting.setPaymentUpiId(helper.trimToNull(request.paymentUpiId()));
        setting.setPaymentInstructions(helper.trimToNull(request.paymentInstructions()));
        setting.setUpdatedAt(Instant.now());

        OrganizationSetting saved = orgSettingRepository.save(setting);
        helper.audit("ORG_SETTINGS_UPDATED", "ORGANIZATION_SETTING", saved.getId(), ipAddress);
        return Map.of(
                "item", mapper.toOrganizationSettingsDto(saved),
                "capabilities", Map.of("canEdit", true)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getNotificationSettings() {
        NotificationSetting setting = notificationSettingRepository.findById(SINGLETON_ID)
                .orElseGet(this::defaultNotificationSetting);
        return Map.of(
                "item", mapper.toNotificationSettingsDto(setting),
                "capabilities", Map.of("canEdit", SecurityUtils.hasAuthority("*") || SecurityUtils.hasAuthority("settings:write"))
        );
    }

    @Override
    @Transactional
    public Map<String, Object> updateNotificationSettings(NotificationSettingsUpdateRequest request, String ipAddress) {
        String digest = request.digestFrequency().trim().toUpperCase();
        if (!VALID_DIGEST_FREQUENCIES.contains(digest)) {
            throw new BusinessRuleException("INVALID_DIGEST_FREQUENCY", "Digest frequency must be IMMEDIATE, HOURLY, DAILY, or WEEKLY.");
        }

        NotificationSetting setting = notificationSettingRepository.findById(SINGLETON_ID)
                .orElseGet(this::defaultNotificationSetting);
        setting.setDigestFrequency(digest);
        setting.setEscalationEmail(helper.trimToNull(request.escalationEmail()));
        if (request.enableEmailNotifications() != null) {
            setting.setEnableEmailNotifications(request.enableEmailNotifications());
        }
        if (request.enableInAppNotifications() != null) {
            setting.setEnableInAppNotifications(request.enableInAppNotifications());
        }
        if (request.notifyOnNewEnquiry() != null) {
            setting.setNotifyOnNewEnquiry(request.notifyOnNewEnquiry());
        }
        if (request.notifyOnQuotationApproval() != null) {
            setting.setNotifyOnQuotationApproval(request.notifyOnQuotationApproval());
        }
        if (request.notifyOnSupportEscalation() != null) {
            setting.setNotifyOnSupportEscalation(request.notifyOnSupportEscalation());
        }
        if (request.notifyOnInvoiceOverdue() != null) {
            setting.setNotifyOnInvoiceOverdue(request.notifyOnInvoiceOverdue());
        }
        setting.setUpdatedAt(Instant.now());

        NotificationSetting saved = notificationSettingRepository.save(setting);
        helper.audit("NOTIFICATION_SETTINGS_UPDATED", "NOTIFICATION_SETTING", saved.getId(), ipAddress);
        return Map.of(
                "item", mapper.toNotificationSettingsDto(saved),
                "capabilities", Map.of("canEdit", true)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getCmsSettings() {
        CmsSetting setting = cmsSettingRepository.findById(SINGLETON_ID)
                .orElseGet(this::defaultCmsSetting);
        boolean canWrite = SecurityUtils.hasAuthority("*") || SecurityUtils.hasAuthority("settings:write");
        boolean isSuperAdmin = SecurityUtils.hasAuthority("*");
        return Map.of(
                "hasCmsApi", true,
                "item", mapper.toCmsSettingsDto(setting),
                "capabilities", Map.of(
                        "hasCmsApi", true,
                        "canEditCms", canWrite,
                        "canEditWebsitePrices", isSuperAdmin
                )
        );
    }

    @Override
    @Transactional
    public Map<String, Object> updateCmsSettings(CmsSettingsUpdateRequest request, String ipAddress) {
        CmsSetting setting = cmsSettingRepository.findById(SINGLETON_ID)
                .orElseGet(this::defaultCmsSetting);
        boolean isSuperAdmin = SecurityUtils.hasAuthority("*");
        setting.setSiteTitle(request.siteTitle().trim());
        setting.setMetaDescription(helper.trimToNull(request.metaDescription()));
        if (request.announcementBannerEnabled() != null) {
            setting.setAnnouncementBannerEnabled(request.announcementBannerEnabled());
        }
        setting.setAnnouncementBannerText(helper.trimToNull(request.announcementBannerText()));
        if (request.maintenanceMode() != null) {
            setting.setMaintenanceMode(request.maintenanceMode());
        }
        setting.setBasicPlanPrice(resolvePlanPriceUpdate(request.basicPlanPrice(), setting.getBasicPlanPrice(), isSuperAdmin));
        setting.setStandardPlanPrice(resolvePlanPriceUpdate(request.standardPlanPrice(), setting.getStandardPlanPrice(), isSuperAdmin));
        setting.setPremiumPlanPrice(resolvePlanPriceUpdate(request.premiumPlanPrice(), setting.getPremiumPlanPrice(), isSuperAdmin));
        setting.setEnterprisePlanPrice(resolvePlanPriceUpdate(request.enterprisePlanPrice(), setting.getEnterprisePlanPrice(), isSuperAdmin));
        setting.setUpdatedAt(Instant.now());

        CmsSetting saved = cmsSettingRepository.save(setting);
        helper.audit("CMS_SETTINGS_UPDATED", "CMS_SETTING", saved.getId(), ipAddress);
        return Map.of(
                "hasCmsApi", true,
                "item", mapper.toCmsSettingsDto(saved),
                "capabilities", Map.of(
                        "hasCmsApi", true,
                        "canEditCms", true,
                        "canEditWebsitePrices", isSuperAdmin
                )
        );
    }

    private String resolvePlanPriceUpdate(String incoming, String current, boolean isSuperAdmin) {
        if (incoming == null) {
            return current;
        }
        String trimmed = incoming.trim();
        if (trimmed.isEmpty()) {
            throw new BusinessRuleException("Website plan prices cannot be blank");
        }
        if (!trimmed.equals(current) && !isSuperAdmin) {
            throw new ForbiddenException("Only Super Admin can update custom website plan prices");
        }
        return trimmed;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getAdminProfile() {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return Map.of(
                "item", toAdminProfileDto(user),
                "capabilities", Map.of("canEditProfile", true, "canEditPreferences", true)
        );
    }

    @Override
    @Transactional
    public Map<String, Object> updateAdminProfile(AdminProfileUpdateRequest request, String ipAddress) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        User user = userRepository.findByIdAndDeletedAtIsNull(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        user.setFullName(request.name().trim());
        user.setPhone(helper.trimToNull(request.phone()));
        user.setJobTitle(helper.trimToNull(request.jobTitle()));
        user.setDepartment(helper.trimToNull(request.department()));
        user.setTimezone(request.timezone().trim());
        if (request.preferences() != null) {
            Map<String, Boolean> merged = new LinkedHashMap<>(authMapper.readPreferences(user.getPreferencesJson()));
            merged.putAll(request.preferences());
            user.setPreferencesJson(authMapper.writePreferences(merged));
        }

        User saved = userRepository.save(user);
        helper.audit("ADMIN_PROFILE_UPDATED", "USER", saved.getId(), ipAddress);
        return Map.of(
                "item", toAdminProfileDto(saved),
                "capabilities", Map.of("canEditProfile", true, "canEditPreferences", true)
        );
    }

    private AdminProfileDto toAdminProfileDto(User user) {
        Set<String> perms = new LinkedHashSet<>();
        String primaryRole = "ADMIN";
        for (Role r : user.getRoles()) {
            primaryRole = r.getCode().name();
            for (Permission p : r.getPermissions()) {
                perms.add(p.getCode());
            }
        }
        return new AdminProfileDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                primaryRole,
                List.copyOf(perms),
                user.getPhone(),
                user.getJobTitle(),
                user.getDepartment(),
                user.getTimezone(),
                user.getLastActiveAt(),
                user.getUpdatedAt(),
                authMapper.readPreferences(user.getPreferencesJson()),
                Map.of("canEditProfile", true, "canEditPreferences", true)
        );
    }

    private OrganizationSetting defaultOrganizationSetting() {
        OrganizationSetting s = new OrganizationSetting();
        s.setId(SINGLETON_ID);
        s.setCompanyName("Friendship");
        s.setLegalName("Friendship IT Services & Consulting Pvt. Ltd.");
        s.setSupportEmail("support@friendship.local");
        s.setWebsiteUrl("http://localhost:5173");
        s.setDefaultTimezone("Asia/Kolkata");
        s.setDefaultCurrency("INR");
        return s;
    }

    private NotificationSetting defaultNotificationSetting() {
        NotificationSetting s = new NotificationSetting();
        s.setId(SINGLETON_ID);
        s.setDigestFrequency("DAILY");
        s.setEscalationEmail("ops@friendship.local");
        return s;
    }

    private CmsSetting defaultCmsSetting() {
        CmsSetting s = new CmsSetting();
        s.setId(SINGLETON_ID);
        s.setSiteTitle("Friendship — Building Strong Connections Through Technology");
        s.setMetaDescription("IT Services & IT Consulting platform.");
        return s;
    }
}
