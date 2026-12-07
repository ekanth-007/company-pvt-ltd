package com.friendship.security;

import com.friendship.entity.Permission;
import com.friendship.entity.Role;
import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import lombok.Getter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

@Getter
public class CustomUserDetails implements UserDetails {

    private final Long id;
    private final String email;
    private final String passwordHash;
    private final String fullName;
    private final UserStatus status;
    private final boolean deleted;
    private final RoleCode primaryRole;
    private final List<String> roles;
    private final List<String> permissions;
    private final Collection<? extends GrantedAuthority> authorities;

    public CustomUserDetails(User user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.passwordHash = user.getPasswordHash();
        this.fullName = user.getFullName();
        this.status = user.getStatus();
        this.deleted = user.getDeletedAt() != null;

        Set<String> roleSet = new LinkedHashSet<>();
        Set<String> permSet = new LinkedHashSet<>();
        Set<GrantedAuthority> authSet = new LinkedHashSet<>();
        RoleCode firstRole = null;

        for (Role role : user.getRoles()) {
            if (firstRole == null) {
                firstRole = role.getCode();
            }
            String roleName = role.getCode().name();
            roleSet.add(roleName);
            authSet.add(new SimpleGrantedAuthority("ROLE_" + roleName));
            for (Permission permission : role.getPermissions()) {
                permSet.add(permission.getCode());
                authSet.add(new SimpleGrantedAuthority(permission.getCode()));
            }
        }

        this.primaryRole = firstRole;
        this.roles = List.copyOf(roleSet);
        this.permissions = List.copyOf(permSet);
        this.authorities = Set.copyOf(authSet);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return !deleted;
    }

    @Override
    public boolean isAccountNonLocked() {
        return status != UserStatus.SUSPENDED;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return !deleted && status == UserStatus.ACTIVE;
    }
}
