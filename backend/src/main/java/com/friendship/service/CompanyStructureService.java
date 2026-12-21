package com.friendship.service;

import com.friendship.dto.request.CompanyWorkflowRequests.DepartmentUpsertRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.DesignationUpsertRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.LeaveDecisionRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.TeamUpsertRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.AdminAttendanceDto;
import com.friendship.dto.response.CompanyWorkflowResponses.AdminLeaveDto;
import com.friendship.dto.response.CompanyWorkflowResponses.DepartmentDto;
import com.friendship.dto.response.CompanyWorkflowResponses.DesignationDto;
import com.friendship.dto.response.CompanyWorkflowResponses.TeamDto;
import java.util.List;

public interface CompanyStructureService {

    List<DepartmentDto> listDepartments();

    DepartmentDto createDepartment(DepartmentUpsertRequest request, String ipAddress);

    DepartmentDto updateDepartment(Long id, DepartmentUpsertRequest request, String ipAddress);

    void deleteDepartment(Long id, String ipAddress);

    List<DesignationDto> listDesignations(Long departmentId);

    DesignationDto createDesignation(DesignationUpsertRequest request, String ipAddress);

    DesignationDto updateDesignation(Long id, DesignationUpsertRequest request, String ipAddress);

    void deleteDesignation(Long id, String ipAddress);

    List<TeamDto> listTeams();

    TeamDto getTeam(Long id);

    TeamDto createTeam(TeamUpsertRequest request, String ipAddress);

    TeamDto updateTeam(Long id, TeamUpsertRequest request, String ipAddress);

    void deleteTeam(Long id, String ipAddress);

    List<AdminLeaveDto> listLeaveRequests(String status);

    AdminLeaveDto reviewLeaveRequest(Long id, LeaveDecisionRequest request, String ipAddress);

    List<AdminAttendanceDto> listRecentAttendance();
}
