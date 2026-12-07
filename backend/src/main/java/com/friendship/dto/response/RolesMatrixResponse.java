package com.friendship.dto.response;

import java.util.List;
import java.util.Map;

public record RolesMatrixResponse(
        List<RoleDefinitionDto> roles,
        List<RoleMatrixRowDto> matrix,
        String authorityNotice,
        Map<String, Object> capabilities
) {
    public record RoleDefinitionDto(
            String code,
            String name,
            String description,
            String portalScope,
            List<String> permissions
    ) {
    }

    public record RoleMatrixRowDto(
            String permission,
            Map<String, Boolean> grantedByRole
    ) {
    }
}
