package com.friendship.service;

import com.friendship.dto.request.CompanyWorkflowRequests.ClientFeedbackCreateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ClientFeedbackResolveRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectMessageCreateRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ClientFeedbackDto;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectMessageDto;
import com.friendship.dto.response.ProjectDto;
import java.util.List;

public interface ProjectCollaborationService {

    List<ProjectMessageDto> listProjectMessagesForStaff(Long projectId);

    ProjectMessageDto postProjectMessageAsStaff(Long projectId, ProjectMessageCreateRequest request, String ipAddress);

    List<ClientFeedbackDto> listProjectFeedbackForStaff(Long projectId);

    ClientFeedbackDto resolveFeedback(Long feedbackId, ClientFeedbackResolveRequest request, String ipAddress);

    List<ProjectMessageDto> listProjectMessagesForClient(Long projectId);

    ProjectMessageDto postProjectMessageAsClient(Long projectId, ProjectMessageCreateRequest request, String ipAddress);

    List<ClientFeedbackDto> listProjectFeedbackForClient(Long projectId);

    ClientFeedbackDto submitFeedbackAsClient(Long projectId, ClientFeedbackCreateRequest request, String ipAddress);

    ProjectDto confirmProjectCompletionAsClient(Long projectId, String note, String ipAddress);
}
