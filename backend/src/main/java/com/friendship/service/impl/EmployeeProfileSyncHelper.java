package com.friendship.service.impl;

import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.User;
import com.friendship.enums.AvailabilityStatus;
import com.friendship.enums.RoleCode;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.UserRepository;
import java.util.HashSet;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ensures internal staff users (non-CLIENT accounts) have corresponding EmployeeProfile rows
 * so the Team Directory never omits bootstrapped or updated staff accounts.
 */
@Component
@RequiredArgsConstructor
public class EmployeeProfileSyncHelper {

    private final EmployeeProfileRepository employeeProfileRepository;
    private final UserRepository userRepository;

    @Transactional
    public String ensureProfileForUser(User user, boolean syncFieldsIfPresent) {
        if (user == null || user.getId() == null || user.getDeletedAt() != null || !isInternalStaff(user)) {
            return null;
        }
        EmployeeProfile profile = employeeProfileRepository.findByUserId(user.getId()).orElse(null);
        if (profile == null) {
            return createDefaultProfile(user).getEmployeeCode();
        }
        if (syncFieldsIfPresent) {
            String jobTitle = trimToNull(user.getJobTitle());
            if (jobTitle != null) {
                profile.setDesignation(jobTitle);
            }
            String dept = trimToNull(user.getDepartment());
            if (dept != null) {
                profile.setDepartment(dept);
            }
            if (trimToNull(profile.getWorkPhone()) == null && trimToNull(user.getPhone()) != null) {
                profile.setWorkPhone(trimToNull(user.getPhone()));
            }
            employeeProfileRepository.save(profile);
        }
        return profile.getEmployeeCode();
    }

    @Transactional
    public void syncAllMissingInternalStaffProfiles() {
        Set<Long> existingProfileUserIds = new HashSet<>(employeeProfileRepository.findAllUserIds());
        userRepository.findAll().stream()
                .filter(u -> u.getDeletedAt() == null)
                .filter(this::isInternalStaff)
                .filter(u -> !existingProfileUserIds.contains(u.getId()))
                .forEach(this::createDefaultProfile);
    }

    private EmployeeProfile createDefaultProfile(User user) {
        EmployeeProfile created = new EmployeeProfile();
        created.setUser(user);
        created.setEmployeeCode(generateUniqueEmployeeCode(user.getId()));
        created.setDesignation(resolveDesignation(user));
        created.setDepartment(resolveDepartment(user));
        created.setWorkPhone(trimToNull(user.getPhone()));
        created.setAvailabilityStatus(AvailabilityStatus.AVAILABLE);
        return employeeProfileRepository.save(created);
    }

    @Transactional(readOnly = true)
    public String findEmployeeCode(Long userId) {
        if (userId == null) {
            return null;
        }
        return employeeProfileRepository.findByUserId(userId)
                .map(EmployeeProfile::getEmployeeCode)
                .orElse(null);
    }

    public String generateUniqueEmployeeCode(Long userId) {
        String base = "EMP-" + userId;
        if (!employeeProfileRepository.existsByEmployeeCodeIgnoreCase(base)) {
            return base;
        }
        int suffix = 1;
        while (employeeProfileRepository.existsByEmployeeCodeIgnoreCase(base + "-" + suffix)) {
            suffix++;
        }
        return base + "-" + suffix;
    }

    private boolean isInternalStaff(User user) {
        return user.getRoles() != null
                && user.getRoles().stream().anyMatch(r -> r.getCode() != RoleCode.CLIENT);
    }

    private String resolveDesignation(User user) {
        String jobTitle = trimToNull(user.getJobTitle());
        if (jobTitle != null) {
            return jobTitle;
        }
        if (user.getRoles() != null && !user.getRoles().isEmpty()) {
            return user.getRoles().iterator().next().getName();
        }
        return "Staff Member";
    }

    private String resolveDepartment(User user) {
        String dept = trimToNull(user.getDepartment());
        return dept != null ? dept : "General";
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
