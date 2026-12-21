package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.TaskCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskReviewRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.TaskDto;
import com.friendship.dto.response.TaskDto.TaskAttachmentDto;
import com.friendship.service.ProjectDeliveryService.DocumentDownload;
import com.friendship.service.TaskWorkspaceService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
@Tag(name = "Task Board", description = "Task lifecycle, assignment, blockers, comments, and activity history")
public class TaskController {

    private final TaskWorkspaceService taskService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:read')")
    @Operation(summary = "List tasks with search, status, priority, assignee, project, blocked, and overdue filters")
    public ResponseEntity<PagedResponse<TaskDto>> listTasks(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String assignee,
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Boolean blockedOnly,
            @RequestParam(required = false) Boolean overdueOnly,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(taskService.listTasks(
                search, status, priority, assignee, projectId, blockedOnly, overdueOnly, page, pageSize));
    }

    @GetMapping("/review-queue")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:read')")
    @Operation(summary = "List tasks submitted for PM/Admin review")
    public ResponseEntity<PagedResponse<TaskDto>> listReviewQueue(
            @RequestParam(required = false) Long projectId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(taskService.listReviewQueue(projectId, page, pageSize));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:read')")
    @Operation(summary = "Get task detail including comments and activity timeline")
    public ResponseEntity<CrmDetailResponse<TaskDto>> getTask(@PathVariable Long id) {
        return ResponseEntity.ok(taskService.getTask(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'projects:write', 'tasks:write')")
    @Operation(summary = "Create a new delivery task")
    public ResponseEntity<CrmDetailResponse<TaskDto>> createTask(
            @Valid @RequestBody TaskCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.createTask(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:write')")
    @Operation(summary = "Update task status, priority, assignee, blocker, or due date")
    public ResponseEntity<CrmDetailResponse<TaskDto>> patchTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(taskService.patchTask(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:write')")
    @Operation(summary = "Update task details")
    public ResponseEntity<CrmDetailResponse<TaskDto>> updateTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(taskService.patchTask(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/{id}/comments")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:write')")
    @Operation(summary = "Add a comment to a task")
    public ResponseEntity<CrmDetailResponse<TaskDto>> addComment(
            @PathVariable Long id,
            @Valid @RequestBody TaskCommentRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.addComment(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/{id}/review")
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:write')")
    @Operation(summary = "Approve or reject/request revisions on a submitted task")
    public ResponseEntity<CrmDetailResponse<TaskDto>> reviewTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskReviewRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(taskService.reviewTask(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping(value = "/{id}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'tasks:write')")
    @Operation(summary = "Upload an attachment to a task")
    public ResponseEntity<TaskAttachmentDto> uploadAttachment(
            @PathVariable Long id,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String attachmentType,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(taskService.uploadTaskAttachment(id, file, attachmentType, false, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/{id}/attachments/{attachmentId}/download")
    @PreAuthorize("hasAnyAuthority('*', 'tasks:read')")
    @Operation(summary = "Download a task attachment (authorized assignee or managing staff)")
    public ResponseEntity<Resource> downloadAttachment(
            @PathVariable Long id,
            @PathVariable Long attachmentId
    ) {
        DocumentDownload download = taskService.downloadTaskAttachment(id, attachmentId);
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(download.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .contentType(MediaType.parseMediaType(download.mimeType()))
                .body(download.resource());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete task")
    public ResponseEntity<MessageResponse> deleteTask(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        taskService.deleteTask(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Task deleted."));
    }
}
