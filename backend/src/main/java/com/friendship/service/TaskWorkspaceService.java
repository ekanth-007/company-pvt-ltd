package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.TaskCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskReviewRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.TaskDto;
import com.friendship.dto.response.TaskDto.TaskAttachmentDto;
import com.friendship.service.ProjectDeliveryService.DocumentDownload;
import org.springframework.web.multipart.MultipartFile;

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

    PagedResponse<TaskDto> listReviewQueue(Long projectId, Integer page, Integer pageSize);

    CrmDetailResponse<TaskDto> getTask(Long id);

    CrmDetailResponse<TaskDto> createTask(TaskCreateRequest request, String ipAddress);

    CrmDetailResponse<TaskDto> patchTask(Long id, TaskPatchRequest request, String ipAddress);

    CrmDetailResponse<TaskDto> reviewTask(Long id, TaskReviewRequest request, String ipAddress);

    CrmDetailResponse<TaskDto> addComment(Long id, TaskCommentRequest request, String ipAddress);

    TaskAttachmentDto uploadTaskAttachment(Long taskId, MultipartFile file, String attachmentType, boolean employeeScoped, String ipAddress);

    DocumentDownload downloadTaskAttachment(Long taskId, Long attachmentId);

    void deleteTask(Long id, String ipAddress);
}
