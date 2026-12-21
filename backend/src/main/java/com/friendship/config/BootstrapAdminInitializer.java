package com.friendship.config;

import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.service.AuditLogService;
import com.friendship.service.impl.EmployeeProfileSyncHelper;
import java.util.HashSet;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Optionally provisions an initial SUPER_ADMIN account when BOOTSTRAP_ADMIN_EMAIL and
 * BOOTSTRAP_ADMIN_PASSWORD are configured and no active SUPER_ADMIN exists yet.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BootstrapAdminInitializer implements ApplicationRunner {

    private final AppProperties appProperties;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final EmployeeProfileSyncHelper employeeProfileSyncHelper;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        try {
            String email = appProperties.getBootstrap().getSuperAdminEmail();
            String password = appProperties.getBootstrap().getSuperAdminPassword();
            if (email != null && !email.isBlank() && password != null && !password.isBlank()) {
                String normalizedEmail = email.trim().toLowerCase();
                if (userRepository.countActiveUsersByRole(RoleCode.SUPER_ADMIN) == 0
                        && !userRepository.existsByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)) {
                    Role superAdminRole = roleRepository.findByCode(RoleCode.SUPER_ADMIN)
                            .orElseThrow(() -> new IllegalStateException("SUPER_ADMIN role missing from database"));

                    String name = appProperties.getBootstrap().getSuperAdminName();
                    User admin = new User();
                    admin.setEmail(normalizedEmail);
                    admin.setPasswordHash(passwordEncoder.encode(password));
                    admin.setFullName((name != null && !name.isBlank()) ? name.trim() : "Platform Super Admin");
                    admin.setDepartment("Executive & Governance");
                    admin.setJobTitle("Platform Super Admin");
                    admin.setStatus(UserStatus.ACTIVE);
                    admin.setRoles(new HashSet<>(Set.of(superAdminRole)));

                    User saved = userRepository.save(admin);
                    employeeProfileSyncHelper.ensureProfileForUser(saved, false);
                    auditLogService.record(saved, "SYSTEM_BOOTSTRAP_SUPER_ADMIN", "USER", String.valueOf(saved.getId()), null, "localhost");
                    log.info("Bootstrapped initial SUPER_ADMIN account for {}", normalizedEmail);
                }
            }
        } finally {
            employeeProfileSyncHelper.syncAllMissingInternalStaffProfiles();
        }
    }
}
