package com.friendship.security;

import com.friendship.enums.RoleCode;
import com.friendship.exception.UnauthorizedException;
import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static Optional<CustomUserDetails> getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return Optional.empty();
        }
        Object principal = auth.getPrincipal();
        if (principal instanceof CustomUserDetails details) {
            return Optional.of(details);
        }
        return Optional.empty();
    }

    public static CustomUserDetails requireCurrentUser() {
        return getCurrentUser().orElseThrow(() -> new UnauthorizedException("Authentication is required."));
    }

    public static boolean hasAuthority(String authority) {
        return getCurrentUser()
                .map(user -> user.getAuthorities().stream()
                        .anyMatch(a -> "*".equals(a.getAuthority()) || authority.equals(a.getAuthority())))
                .orElse(false);
    }

    public static boolean hasRole(RoleCode roleCode) {
        if (roleCode == null) {
            return false;
        }
        String roleAuthority = "ROLE_" + roleCode.name();
        return getCurrentUser()
                .map(user -> user.getAuthorities().stream()
                        .anyMatch(a -> roleAuthority.equals(a.getAuthority())))
                .orElse(false);
    }

    public static boolean isCompanyAdmin() {
        return hasAuthority("*") || hasRole(RoleCode.ADMIN);
    }

    public static boolean isProjectScopedStaffRole() {
        if (isCompanyAdmin()) {
            return false;
        }
        return hasRole(RoleCode.PROJECT_MANAGER)
                || hasRole(RoleCode.DEVELOPER)
                || hasRole(RoleCode.EMPLOYEE);
    }
}
