package com.friendship.dto.response;

import java.util.List;

public record AuthUserDto(
        Long id,
        String employeeCode,
        String name,
        String email,
        String role,
        List<String> roles,
        List<String> permissions,
        String organizationName,
        boolean isDevMock
) {
}
