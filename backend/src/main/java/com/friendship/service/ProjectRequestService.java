package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectRequestCreateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectRequestDecisionRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectRequestDto;
import com.friendship.dto.response.DocumentDto;
import org.springframework.web.multipart.MultipartFile;

public interface ProjectRequestService {

    PagedResponse<ProjectRequestDto> listAdminRequests(String status, String search, Long organizationId, Integer page, Integer pageSize);

    ProjectRequestDto getAdminRequest(Long id);

    ProjectRequestDto decideAdminRequest(Long id, ProjectRequestDecisionRequest request, String ipAddress);

    PagedResponse<ProjectRequestDto> listClientRequests(Long organizationId, String status, Integer page, Integer pageSize);

    ProjectRequestDto getClientRequest(Long id);

    ProjectRequestDto submitClientRequest(ProjectRequestCreateRequest request, String ipAddress);

    DocumentDto uploadClientRequestReferenceDocument(Long requestId, MultipartFile file, String title, String ipAddress);
}
