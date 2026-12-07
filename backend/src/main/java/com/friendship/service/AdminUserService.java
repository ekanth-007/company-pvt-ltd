package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.UserStatusRequest;
import com.friendship.dto.request.UserUpsertRequest;
import com.friendship.dto.response.RolesMatrixResponse;
import com.friendship.dto.response.UserDto;

public interface AdminUserService {

    PagedResponse<UserDto> listUsers(String search, String role, String status, Integer page, Integer pageSize);

    UserDto getUser(Long id);

    UserDto createUser(UserUpsertRequest request, String ipAddress);

    UserDto updateUser(Long id, UserUpsertRequest request, String ipAddress);

    UserDto toggleStatus(Long id, UserStatusRequest request, String ipAddress);

    void deleteUser(Long id, String ipAddress);

    RolesMatrixResponse getRolesMatrix();
}
