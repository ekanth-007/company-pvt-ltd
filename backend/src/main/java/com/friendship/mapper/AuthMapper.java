package com.friendship.mapper;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.dto.response.AuthUserDto;
import com.friendship.dto.response.UserDto;
import com.friendship.dto.response.UserProfileDto;
import com.friendship.entity.Permission;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.security.CustomUserDetails;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AuthMapper {

    private static final TypeReference<Map<String, Boolean>> PREFS_TYPE = new TypeReference<>() {};
    private final ObjectMapper objectMapper;

    public AuthUserDto toAuthUserDto(CustomUserDetails details, String organizationName, String employeeCode) {
        String primaryRole = details.getPrimaryRole() != null
                ? details.getPrimaryRole().name()
                : (details.getRoles().isEmpty() ? null : details.getRoles().get(0));
        return new AuthUserDto(
                details.getId(),
                employeeCode,
                details.getFullName(),
                details.getEmail(),
                primaryRole,
                details.getRoles(),
                details.getPermissions(),
                organizationName,
                false
        );
    }

    public AuthUserDto toAuthUserDto(User user, String organizationName) {
        return toAuthUserDto(new CustomUserDetails(user), organizationName, null);
    }

    public AuthUserDto toAuthUserDto(User user, String organizationName, String employeeCode) {
        return toAuthUserDto(new CustomUserDetails(user), organizationName, employeeCode);
    }

    public UserDto toUserDto(User user) {
        return toUserDto(user, null);
    }

    public UserDto toUserDto(User user, String employeeCode) {
        List<String> roleCodes = user.getRoles().stream()
                .map(role -> role.getCode().name())
                .sorted()
                .toList();
        String primaryRole = roleCodes.isEmpty() ? null : roleCodes.get(0);
        return new UserDto(
                user.getId(),
                employeeCode,
                user.getFullName(),
                user.getEmail(),
                primaryRole,
                roleCodes,
                user.getDepartment(),
                user.getJobTitle(),
                user.getStatus().name(),
                user.getPhone(),
                user.getTimezone(),
                user.getLastActiveAt(),
                user.getCreatedAt()
        );
    }

    public UserProfileDto toUserProfileDto(User user) {
        Set<String> perms = new LinkedHashSet<>();
        String primaryRole = null;
        for (Role role : user.getRoles()) {
            if (primaryRole == null) {
                primaryRole = role.getCode().name();
            }
            for (Permission permission : role.getPermissions()) {
                perms.add(permission.getCode());
            }
        }
        return new UserProfileDto(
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
                readPreferences(user.getPreferencesJson())
        );
    }

    public Map<String, Boolean> readPreferences(String json) {
        if (json == null || json.isBlank()) {
            return defaultPreferences();
        }
        try {
            Map<String, Boolean> parsed = objectMapper.readValue(json, PREFS_TYPE);
            return parsed != null ? parsed : defaultPreferences();
        } catch (Exception ex) {
            return defaultPreferences();
        }
    }

    public String writePreferences(Map<String, Boolean> prefs) {
        Map<String, Boolean> safe = prefs != null ? prefs : Collections.emptyMap();
        try {
            return objectMapper.writeValueAsString(safe);
        } catch (Exception ex) {
            return "{}";
        }
    }

    private Map<String, Boolean> defaultPreferences() {
        Map<String, Boolean> defaults = new LinkedHashMap<>();
        defaults.put("notifyNewEnquiries", true);
        defaults.put("notifySupportEscalations", true);
        defaults.put("notifyBillingAlerts", true);
        defaults.put("notifySecurityAuditEvents", true);
        defaults.put("notifyDailyDigest", false);
        return defaults;
    }
}
