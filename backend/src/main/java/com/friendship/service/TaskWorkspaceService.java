package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.TaskCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.TaskDto;

public interface TaskWorkspaceService {

    PagedResponse<TaskDto> listTasks(
            String search,
            String status,
            String priority,
            String assignee,
            Long projectId,
            Boolean blockedOnly,
            Boolean overdueOnly,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<TaskDto> getTask(Long id);

    CrmDetailResponse<TaskDto> createTask(TaskCreateRequest request, String ipAddress);

    CrmDetailResponse<TaskDto> patchTask(Long id, TaskPatchRequest request, String ipAddress);

    CrmDetailResponse<TaskDto> addComment(Long id, TaskCommentRequest request, String ipAddress);

    void deleteTask(Long id, String ipAddress);
}
