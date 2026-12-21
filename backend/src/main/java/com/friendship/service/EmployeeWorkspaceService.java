package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.EmployeeRequests.AttendanceActionRequest;
import com.friendship.dto.request.EmployeeRequests.EmployeeProfileUpdateRequest;
import com.friendship.dto.request.EmployeeRequests.LeaveCreateRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskCommentRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskPatchRequest;
import com.friendship.dto.request.TaskCreateRequest.TaskSubmitRequest;
import com.friendship.dto.request.TeamMemberUpsertRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.EmployeeResponses.EmployeeAttendanceResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeDashboardResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeLeaveResponse;
import com.friendship.dto.response.EmployeeResponses.EmployeeProfileDto;
import com.friendship.dto.response.EmployeeResponses.EmployeeProjectDetailResponse;
import com.friendship.dto.response.EmployeeResponses.LeaveItemDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.TaskDto;
import com.friendship.dto.response.TaskDto.TaskAttachmentDto;
import com.friendship.dto.response.TeamMemberDto;
import org.springframework.web.multipart.MultipartFile;

public interface EmployeeWorkspaceService {

    PagedResponse<TeamMemberDto> listTeamMembers(
            String search,
            String department,
            String status,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<TeamMemberDto> getTeamMember(Long id);

    CrmDetailResponse<TeamMemberDto> upsertTeamMember(TeamMemberUpsertRequest request, String ipAddress);

    EmployeeDashboardResponse getDashboard();

    PagedResponse<ProjectDto> listMyProjects(String search, String status, Integer page, Integer pageSize);

    EmployeeProjectDetailResponse getMyProject(Long id);

    PagedResponse<TaskDto> listMyTasks(
            String search,
            String status,
            String priority,
            Boolean blockedOnly,
            Boolean overdueOnly,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<TaskDto> getMyTask(Long id);

    CrmDetailResponse<TaskDto> updateMyTask(Long id, TaskPatchRequest request, String ipAddress);

    CrmDetailResponse<TaskDto> startMyTask(Long id, String ipAddress);

    CrmDetailResponse<TaskDto> submitMyTask(Long id, TaskSubmitRequest request, String ipAddress);

    TaskAttachmentDto uploadMyTaskAttachment(Long id, MultipartFile file, String attachmentType, String ipAddress);

    CrmDetailResponse<TaskDto> addMyTaskComment(Long id, TaskCommentRequest request, String ipAddress);

    PagedResponse<DocumentDto> listMyDocuments(
            String search,
            String category,
            Long projectId,
            Integer page,
            Integer pageSize
    );

    EmployeeAttendanceResponse getAttendance();

    EmployeeAttendanceResponse recordAttendance(AttendanceActionRequest request, String ipAddress);

    EmployeeLeaveResponse getLeaveRequests();

    LeaveItemDto submitLeaveRequest(LeaveCreateRequest request, String ipAddress);

    EmployeeProfileDto getEmployeeProfile();

    EmployeeProfileDto updateEmployeeProfile(EmployeeProfileUpdateRequest request, String ipAddress);

    java.util.List<java.util.Map<String, Object>> listAssignableStaff();
}
