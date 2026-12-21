package com.friendship.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.UserStatusRequest;
import com.friendship.dto.request.UserUpsertRequest;
import com.friendship.dto.response.RolesMatrixResponse;
import com.friendship.dto.response.RolesMatrixResponse.RoleDefinitionDto;
import com.friendship.dto.response.RolesMatrixResponse.RoleMatrixRowDto;
import com.friendship.dto.response.UserDto;
import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.Permission;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.DuplicateResourceException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.AuthMapper;
import com.friendship.repository.EmployeeProfileRepository;
import com.friendship.repository.PermissionRepository;
import com.friendship.repository.RefreshTokenRepository;
import com.friendship.repository.RoleRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.AdminUserService;
import com.friendship.service.AuditLogService;
import com.friendship.util.HashUtils;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminUserServiceImpl implements AdminUserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final EmployeeProfileRepository employeeProfileRepository;
    private final EmployeeProfileSyncHelper employeeProfileSyncHelper;
    private final PasswordEncoder passwordEncoder;
    private final AuthMapper authMapper;
    private final AuditLogService auditLogService;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<UserDto> listUsers(
            String search,
            String role,
            String status,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");

        Specification<User> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                Subquery<Long> codeMatch = query.subquery(Long.class);
                Root<EmployeeProfile> epRoot = codeMatch.from(EmployeeProfile.class);
                codeMatch.select(epRoot.get("user").get("id"))
                        .where(cb.like(cb.lower(epRoot.get("employeeCode")), pattern));
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("fullName")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern),
                        cb.like(cb.lower(root.get("department")), pattern),
                        cb.like(cb.lower(root.get("jobTitle")), pattern),
                        root.get("id").in(codeMatch)
                ));
            }

            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    UserStatus parsedStatus = UserStatus.valueOf(status.trim().toUpperCase());
                    predicates.add(cb.equal(root.get("status"), parsedStatus));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }

            if (role != null && !role.isBlank() && !"ALL".equalsIgnoreCase(role)) {
                try {
                    RoleCode parsedRole = RoleCode.valueOf(role.trim().toUpperCase());
                    query.distinct(true);
                    Join<User, Role> roleJoin = root.join("roles");
                    predicates.add(cb.equal(roleJoin.get("code"), parsedRole));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Map<Long, String> employeeCodesByUserId = employeeProfileRepository.findAll().stream()
                .collect(Collectors.toMap(
                        ep -> ep.getUser().getId(),
                        EmployeeProfile::getEmployeeCode,
                        (a, b) -> a
                ));
        Page<UserDto> result = userRepository.findAll(spec, pageable)
                .map(u -> authMapper.toUserDto(u, employeeCodesByUserId.get(u.getId())));
        boolean canWriteUsers = SecurityUtils.hasAuthority("users:write");
        Map<String, Object> capabilities = Map.of(
                "canCreate", canWriteUsers,
                "canEdit", canWriteUsers,
                "canToggleStatus", canWriteUsers
        );
        Map<String, Object> summary = Map.of(
                "totalUsers", userRepository.countByDeletedAtIsNull(),
                "activeUsers", userRepository.countByStatusAndDeletedAtIsNull(UserStatus.ACTIVE),
                "invitedUsers", userRepository.countByStatusAndDeletedAtIsNull(UserStatus.INVITED),
                "suspendedUsers", userRepository.countByStatusAndDeletedAtIsNull(UserStatus.SUSPENDED)
        );
        return PagedResponse.of(result, capabilities, summary, null);
    }

    @Override
    @Transactional(readOnly = true)
    public UserDto getUser(Long id) {
        User user = userRepository.findById(id)
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return authMapper.toUserDto(user, employeeProfileSyncHelper.findEmployeeCode(user.getId()));
    }

    @Override
    @Transactional
    public UserDto createUser(UserUpsertRequest request, String ipAddress) {
        if (request.role() == RoleCode.SUPER_ADMIN && !SecurityUtils.hasAuthority("*")) {
            throw new ForbiddenException("Only SUPER_ADMIN can create a SUPER_ADMIN account.");
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)) {
            throw new DuplicateResourceException("A user with email '" + normalizedEmail + "' already exists.");
        }

        Role role = roleRepository.findByCode(request.role())
                .orElseThrow(() -> new BusinessRuleException("INVALID_ROLE", "Unsupported role: " + request.role()));

        String rawPassword = (request.password() != null && !request.password().isBlank())
                ? request.password()
                : HashUtils.generateOpaqueToken(24);

        User user = new User();
        user.setFullName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setDepartment(trimToNull(request.department()));
        user.setJobTitle(trimToNull(request.jobTitle()));
        user.setStatus(request.status() != null ? request.status() : UserStatus.ACTIVE);
        user.setRoles(new HashSet<>(Set.of(role)));

        User saved = userRepository.save(user);
        String employeeCode = request.role() != RoleCode.CLIENT
                ? employeeProfileSyncHelper.ensureProfileForUser(saved, false)
                : null;
        auditCurrentActor("ADMIN_USER_CREATED", String.valueOf(saved.getId()), ipAddress);
        return authMapper.toUserDto(saved, employeeCode);
    }

    @Override
    @Transactional
    public UserDto updateUser(Long id, UserUpsertRequest request, String ipAddress) {
        User user = userRepository.findById(id)
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        boolean wasSuperAdmin = user.getRoles().stream().anyMatch(r -> r.getCode() == RoleCode.SUPER_ADMIN);
        boolean willBeSuperAdmin = request.role() == RoleCode.SUPER_ADMIN;
        if ((wasSuperAdmin || willBeSuperAdmin) && !SecurityUtils.hasAuthority("*")) {
            throw new ForbiddenException("Only SUPER_ADMIN can assign or modify SUPER_ADMIN accounts.");
        }

        String normalizedEmail = request.email().trim().toLowerCase();
        if (!normalizedEmail.equalsIgnoreCase(user.getEmail())
                && userRepository.existsByEmailIgnoreCaseAndDeletedAtIsNull(normalizedEmail)) {
            throw new DuplicateResourceException("A user with email '" + normalizedEmail + "' already exists.");
        }

        UserStatus targetStatus = request.status() != null ? request.status() : user.getStatus();

        if (wasSuperAdmin && (!willBeSuperAdmin || targetStatus != UserStatus.ACTIVE)
                && userRepository.countActiveUsersByRole(RoleCode.SUPER_ADMIN) <= 1) {
            throw new BusinessRuleException("LAST_SUPER_ADMIN", "Cannot remove or deactivate the last active SUPER_ADMIN.");
        }

        Role role = roleRepository.findByCode(request.role())
                .orElseThrow(() -> new BusinessRuleException("INVALID_ROLE", "Unsupported role: " + request.role()));

        user.setFullName(request.name().trim());
        user.setEmail(normalizedEmail);
        user.setDepartment(trimToNull(request.department()));
        user.setJobTitle(trimToNull(request.jobTitle()));
        user.setStatus(targetStatus);
        user.setRoles(new java.util.HashSet<>(Set.of(role)));
        if (request.password() != null && !request.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }

        User saved = userRepository.save(user);
        String employeeCode = request.role() != RoleCode.CLIENT
                ? employeeProfileSyncHelper.ensureProfileForUser(saved, true)
                : employeeProfileSyncHelper.findEmployeeCode(saved.getId());
        if (targetStatus != UserStatus.ACTIVE) {
            refreshTokenRepository.revokeAllForUser(saved.getId(), Instant.now());
        }
        auditCurrentActor("ADMIN_USER_UPDATED", String.valueOf(saved.getId()), ipAddress);
        return authMapper.toUserDto(saved, employeeCode);
    }

    @Override
    @Transactional
    public UserDto toggleStatus(Long id, UserStatusRequest request, String ipAddress) {
        User user = userRepository.findById(id)
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Long currentUserId = SecurityUtils.getCurrentUser().map(u -> u.getId()).orElse(null);
        if (currentUserId != null && currentUserId.equals(id) && request.status() != UserStatus.ACTIVE) {
            throw new BusinessRuleException("SELF_DEACTIVATION", "You cannot deactivate or suspend your own active account.");
        }

        boolean isSuperAdmin = user.getRoles().stream().anyMatch(r -> r.getCode() == RoleCode.SUPER_ADMIN);
        if (isSuperAdmin && !SecurityUtils.hasAuthority("*")) {
            throw new ForbiddenException("Only SUPER_ADMIN can modify SUPER_ADMIN account status.");
        }
        if (isSuperAdmin && request.status() != UserStatus.ACTIVE
                && userRepository.countActiveUsersByRole(RoleCode.SUPER_ADMIN) <= 1) {
            throw new BusinessRuleException("LAST_SUPER_ADMIN", "Cannot deactivate the last active SUPER_ADMIN.");
        }

        user.setStatus(request.status());
        User saved = userRepository.save(user);
        if (request.status() != UserStatus.ACTIVE) {
            refreshTokenRepository.revokeAllForUser(saved.getId(), Instant.now());
        }
        auditCurrentActor("ADMIN_USER_STATUS_CHANGED", String.valueOf(saved.getId()), ipAddress);
        return authMapper.toUserDto(saved, employeeProfileSyncHelper.findEmployeeCode(saved.getId()));
    }

    @Override
    @Transactional
    public void deleteUser(Long id, String ipAddress) {
        User user = userRepository.findById(id)
                .filter(u -> u.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        Long currentUserId = SecurityUtils.getCurrentUser().map(u -> u.getId()).orElse(null);
        if (currentUserId != null && currentUserId.equals(id)) {
            throw new BusinessRuleException("CANNOT_DELETE_SELF", "You cannot delete your own active SUPER_ADMIN account.");
        }

        boolean isSuperAdmin = user.getRoles().stream().anyMatch(r -> r.getCode() == RoleCode.SUPER_ADMIN);
        if (isSuperAdmin && userRepository.countActiveUsersByRole(RoleCode.SUPER_ADMIN) <= 1) {
            throw new BusinessRuleException("LAST_SUPER_ADMIN", "Cannot delete the last active SUPER_ADMIN account.");
        }

        refreshTokenRepository.revokeAllForUser(user.getId(), Instant.now());
        user.getRoles().clear();
        userRepository.flush();
        userRepository.delete(user);
        userRepository.flush();
        auditCurrentActor("ADMIN_USER_DELETED", String.valueOf(id), ipAddress);
    }

    @Override
    @Transactional(readOnly = true)
    public RolesMatrixResponse getRolesMatrix() {
        List<Role> roles = roleRepository.findAllByOrderByIdAsc();
        List<Permission> allPermissions = permissionRepository.findAll();

        List<RoleDefinitionDto> roleDefs = roles.stream()
                .map(r -> new RoleDefinitionDto(
                        r.getCode().name(),
                        r.getName(),
                        r.getDescription(),
                        r.getPortalScope(),
                        r.getPermissions().stream().map(Permission::getCode).sorted().toList()
                ))
                .toList();

        List<RoleMatrixRowDto> matrixRows = allPermissions.stream()
                .sorted((a, b) -> a.getCode().compareToIgnoreCase(b.getCode()))
                .map(perm -> {
                    Map<String, Boolean> granted = new LinkedHashMap<>();
                    for (Role role : roles) {
                        Set<String> codes = role.getPermissions().stream()
                                .map(Permission::getCode)
                                .collect(Collectors.toSet());
                        granted.put(role.getCode().name(), codes.contains("*") || codes.contains(perm.getCode()));
                    }
                    return new RoleMatrixRowDto(perm.getCode(), granted);
                })
                .toList();

        return new RolesMatrixResponse(
                roleDefs,
                matrixRows,
                "Spring Boot backend is authoritative for all authentication, role assignment, organization scope, and permission enforcement.",
                Map.of("canEditPermissions", false)
        );
    }

    private void auditCurrentActor(String action, String entityId, String ipAddress) {
        User actor = SecurityUtils.getCurrentUser()
                .flatMap(d -> userRepository.findById(d.getId()))
                .orElse(null);
        auditLogService.record(actor, action, "USER", entityId, null, ipAddress);
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
