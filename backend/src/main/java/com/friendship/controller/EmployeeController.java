package com.friendship.controller;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.EmployeeRequests.AttendanceActionRequest;
import com.friendship.dto.request.EmployeeRequests.EmployeeProfileUpdateRequest;
import com.friendship.dto.request.EmployeeRequests.LeaveCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskSubmitRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.EmployeeResponses.EmployeeAttendanceResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeDashboardResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeLeaveResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeProfileDto;
import com.friendship.dto.response.EmployeeResponses.EmployeeProjectDetailResponse;
import com.friendship.dto.response.EmployeeResponses.LeaveItemDto;
import com.friendship.dto.response.NotificationResponses.NotificationDto;
import com.friendship.dto.response.NotificationResponses.NotificationListResponse;
import com.friendship.dto.response.NotificationResponses.UnreadCountResponse;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.TaskDto;
import com.friendship.dto.response.TaskDto.TaskAttachmentDto;
import com.friendship.enums.PortalScope;
import com.friendship.service.EmployeeWorkspaceService;
import com.friendship.service.NotificationService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/employee")
@RequiredArgsConstructor
@Tag(name = "Employee Workspace", description = "Self-service employee dashboard, assigned projects/tasks/documents, attendance, leave, and profile")
public class EmployeeController {

    private final EmployeeWorkspaceService employeeWorkspaceService;
    private final NotificationService notificationService;

    @GetMapping("/dashboard")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Get personal employee workspace summary dashboard")
    public ResponseEntity<EmployeeDashboardResponse> getDashboard() {
        return ResponseEntity.ok(employeeWorkspaceService.getDashboard());
    }

    @GetMapping("/projects")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "List projects assigned to the authenticated employee")
    public ResponseEntity<PagedResponse<ProjectDto>> listMyProjects(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.listMyProjects(search, status, page, pageSize));
    }

    @GetMapping("/projects/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Get assigned project detail for the authenticated employee")
    public ResponseEntity<EmployeeProjectDetailResponse> getMyProject(@PathVariable Long id) {
        return ResponseEntity.ok(employeeWorkspaceService.getMyProject(id));
    }

    @GetMapping("/tasks")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "List tasks assigned to the authenticated employee")
    public ResponseEntity<PagedResponse<TaskDto>> listMyTasks(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) Boolean blockedOnly,
            @RequestParam(required = false) Boolean overdueOnly,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.listMyTasks(
                search, status, priority, blockedOnly, overdueOnly, page, pageSize));
    }

    @GetMapping("/tasks/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Get assigned task detail for the authenticated employee")
    public ResponseEntity<CrmDetailResponse<TaskDto>> getMyTask(@PathVariable Long id) {
        return ResponseEntity.ok(employeeWorkspaceService.getMyTask(id));
    }

    @PatchMapping({"/tasks/{id}", "/tasks/{id}/status"})
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Update status, progress, or blocker on a task assigned to the authenticated employee")
    public ResponseEntity<CrmDetailResponse<TaskDto>> updateMyTask(
            @PathVariable Long id,
            @Valid @RequestBody TaskPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.updateMyTask(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/tasks/{id}/start")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Start an assigned task (moves status to IN_PROGRESS)")
    public ResponseEntity<CrmDetailResponse<TaskDto>> startMyTask(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.startMyTask(
                id, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/tasks/{id}/submit")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Submit completed or corrected work for Project Manager review")
    public ResponseEntity<CrmDetailResponse<TaskDto>> submitMyTask(
            @PathVariable Long id,
            @RequestBody(required = false) @Valid TaskSubmitRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.submitMyTask(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping(value = "/tasks/{id}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Upload work submission attachment to an assigned task")
    public ResponseEntity<TaskAttachmentDto> uploadMyTaskAttachment(
            @PathVariable Long id,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String attachmentType,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(employeeWorkspaceService.uploadMyTaskAttachment(
                        id, file, attachmentType, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/tasks/{id}/comments")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Add a comment on a task assigned to the authenticated employee")
    public ResponseEntity<CrmDetailResponse<TaskDto>> addMyTaskComment(
            @PathVariable Long id,
            @Valid @RequestBody TaskCommentRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(employeeWorkspaceService.addMyTaskComment(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/documents")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "List documents belonging to projects assigned to the authenticated employee")
    public ResponseEntity<PagedResponse<DocumentDto>> listMyDocuments(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Long projectId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.listMyDocuments(search, category, projectId, page, pageSize));
    }

    @GetMapping("/attendance")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:read', 'employee:access', 'admin:access')")
    @Operation(summary = "Get personal attendance summary and history")
    public ResponseEntity<EmployeeAttendanceResponse> getAttendance() {
        return ResponseEntity.ok(employeeWorkspaceService.getAttendance());
    }

    @GetMapping("/attendance/today")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:read', 'employee:access', 'admin:access')")
    @Operation(summary = "Get today's attendance and late-login approval state for current employee")
    public ResponseEntity<EmployeeAttendanceResponse> getTodayAttendance() {
        return ResponseEntity.ok(employeeWorkspaceService.getAttendance());
    }

    @GetMapping("/attendance/history")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:read', 'employee:access', 'admin:access')")
    @Operation(summary = "Get attendance history, monthly summary, calendar, and denied login attempts")
    public ResponseEntity<EmployeeAttendanceResponse> getAttendanceHistory() {
        return ResponseEntity.ok(employeeWorkspaceService.getAttendance());
    }

    @PostMapping("/attendance/check-out")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:read', 'employee:access', 'admin:access')")
    @Operation(summary = "Record employee check-out timestamp and compute working duration")
    public ResponseEntity<EmployeeAttendanceResponse> checkOutAttendance(HttpServletRequest httpRequest) {
        return ResponseEntity.ok(employeeWorkspaceService.recordAttendance(
                new AttendanceActionRequest("CHECK_OUT"), RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/attendance")
    @PreAuthorize("hasAnyAuthority('*', 'attendance:read', 'employee:access', 'admin:access')")
    @Operation(summary = "Record employee check-in or check-out action")
    public ResponseEntity<EmployeeAttendanceResponse> recordAttendance(
            @Valid @RequestBody AttendanceActionRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.recordAttendance(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/leave")
    @PreAuthorize("hasAnyAuthority('*', 'leave:read', 'employee:access', 'admin:access')")
    @Operation(summary = "Get personal leave balances and request history")
    public ResponseEntity<EmployeeLeaveResponse> getLeaveRequests() {
        return ResponseEntity.ok(employeeWorkspaceService.getLeaveRequests());
    }

    @PostMapping("/leave")
    @PreAuthorize("hasAnyAuthority('*', 'leave:read', 'employee:access', 'admin:access')")
    @Operation(summary = "Submit a leave request")
    public ResponseEntity<LeaveItemDto> submitLeaveRequest(
            @Valid @RequestBody LeaveCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(employeeWorkspaceService.submitLeaveRequest(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/profile")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Get personal employee profile")
    public ResponseEntity<EmployeeProfileDto> getEmployeeProfile() {
        return ResponseEntity.ok(employeeWorkspaceService.getEmployeeProfile());
    }

    @RequestMapping(value = "/profile", method = {RequestMethod.PUT, RequestMethod.PATCH})
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Update personal employee profile fields")
    public ResponseEntity<EmployeeProfileDto> updateEmployeeProfile(
            @Valid @RequestBody EmployeeProfileUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(employeeWorkspaceService.updateEmployeeProfile(
                request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/notifications")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "List employee portal notifications for the authenticated user")
    public ResponseEntity<NotificationListResponse> listNotifications(
            @RequestParam(required = false) Boolean unreadOnly,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(notificationService.listMyNotifications(
                PortalScope.EMPLOYEE, unreadOnly, category, page, pageSize));
    }

    @GetMapping("/notifications/unread-count")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Get unread employee portal notification count")
    public ResponseEntity<UnreadCountResponse> getUnreadNotificationCount() {
        return ResponseEntity.ok(notificationService.getMyUnreadCount(PortalScope.EMPLOYEE));
    }

    @PatchMapping("/notifications/{id}/read")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Mark an employee portal notification as read")
    public ResponseEntity<CrmDetailResponse<NotificationDto>> markNotificationRead(@PathVariable Long id) {
        return ResponseEntity.ok(notificationService.markRead(id, PortalScope.EMPLOYEE));
    }

    @PostMapping("/notifications/mark-all-read")
    @PreAuthorize("hasAnyAuthority('*', 'employee:access', 'admin:access')")
    @Operation(summary = "Mark all employee portal notifications as read")
    public ResponseEntity<Map<String, Object>> markAllNotificationsRead() {
        return ResponseEntity.ok(notificationService.markAllRead(PortalScope.EMPLOYEE));
    }
}
