package com.friendship.service;

import com.friendship.dto.request.SettingsRequests.AdminProfileUpdateRequest;
import com.friendship.dto.request.SettingsRequests.CmsSettingsUpdateRequest;
import com.friendship.dto.request.SettingsRequests.NotificationSettingsUpdateRequest;
import com.friendship.dto.request.SettingsRequests.OrganizationSettingsUpdateRequest;
import java.util.Map;

public interface SettingsAndProfileService {

    Map<String, Object> getOrganizationSettings();

    Map<String, Object> updateOrganizationSettings(OrganizationSettingsUpdateRequest request, String ipAddress);

    Map<String, Object> getNotificationSettings();

    Map<String, Object> updateNotificationSettings(NotificationSettingsUpdateRequest request, String ipAddress);

    Map<String, Object> getCmsSettings();

    Map<String, Object> updateCmsSettings(CmsSettingsUpdateRequest request, String ipAddress);

    Map<String, Object> getAdminProfile();

    Map<String, Object> updateAdminProfile(AdminProfileUpdateRequest request, String ipAddress);
}
