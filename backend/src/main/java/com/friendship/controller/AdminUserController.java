package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.UserStatusRequest;
import com.friendship.dto.request.UserUpsertRequest;
import com.friendship.dto.response.RolesMatrixResponse;
import com.friendship.dto.response.UserDto;
import com.friendship.service.AdminUserService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@Tag(name = "Admin Users & Roles", description = "Platform user provisioning, role assignment, status management, and RBAC matrix")
public class AdminUserController {

    private final AdminUserService adminUserService;

    @GetMapping("/users")
    @PreAuthorize("hasAnyAuthority('*', 'users:read')")
    @Operation(summary = "List platform users with search, role, status filters, and pagination")
    public ResponseEntity<PagedResponse<UserDto>> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(adminUserService.listUsers(search, role, status, page, pageSize));
    }

    @GetMapping("/users/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'users:read')")
    @Operation(summary = "Get a single platform user by ID")
    public ResponseEntity<UserDto> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(adminUserService.getUser(id));
    }

    @PostMapping("/users")
    @PreAuthorize("hasAnyAuthority('*', 'users:write')")
    @Operation(summary = "Create or invite a new platform user")
    public ResponseEntity<UserDto> createUser(
            @Valid @RequestBody UserUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        UserDto created = adminUserService.createUser(request, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/users/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'users:write')")
    @Operation(summary = "Update a platform user's details and role assignment")
    public ResponseEntity<UserDto> replaceUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminUserService.updateUser(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/users/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'users:write')")
    @Operation(summary = "Update a platform user's details and role assignment")
    public ResponseEntity<UserDto> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminUserService.updateUser(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/users/{id}/status")
    @PreAuthorize("hasAnyAuthority('*', 'users:write')")
    @Operation(summary = "Activate, invite, suspend, or deactivate a platform user")
    public ResponseEntity<UserDto> toggleStatus(
            @PathVariable Long id,
            @Valid @RequestBody UserStatusRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(adminUserService.toggleStatus(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/roles")
    @PreAuthorize("hasAnyAuthority('*', 'users:read')")
    @Operation(summary = "Fetch all 7 PRD roles and their backend-authoritative permission matrix")
    public ResponseEntity<RolesMatrixResponse> getRolesMatrix() {
        return ResponseEntity.ok(adminUserService.getRolesMatrix());
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete user account")
    public ResponseEntity<MessageResponse> deleteUser(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        adminUserService.deleteUser(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("User account deleted."));
    }
}
