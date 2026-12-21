package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectPaymentReminderRequest;
import com.friendship.dto.request.DocumentUpsertRequest;
import com.friendship.dto.request.DocumentUpsertRequest.VisibilityPatchRequest;
import com.friendship.dto.request.MilestoneUpsertRequest;
import com.friendship.dto.request.ProjectUpsertRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectStatusHistoryDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.MilestoneDto;
import com.friendship.dto.response.ProjectActivityDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.VisibilityPartitionedResponse;
import com.friendship.enums.VisibilityScope;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

public interface ProjectDeliveryService {

    PagedResponse<ProjectDto> listProjects(
            String search,
            String status,
            String client,
            Long clientId,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<ProjectDto> getProject(Long id);

    CrmDetailResponse<ProjectDto> createProject(ProjectUpsertRequest request, String ipAddress);

    CrmDetailResponse<ProjectDto> updateProject(Long id, ProjectUpsertRequest request, String ipAddress);

    CrmDetailResponse<ProjectDto> completeProject(Long id, String note, String ipAddress);

    java.util.Map<String, Object> requestRemainingPayment(Long id, ProjectPaymentReminderRequest request, String ipAddress);

    List<ProjectStatusHistoryDto> listProjectStatusHistory(Long projectId);

    VisibilityPartitionedResponse<MilestoneDto> listProjectMilestones(Long projectId);

    CrmDetailResponse<MilestoneDto> createMilestone(Long projectId, MilestoneUpsertRequest request, String ipAddress);

    CrmDetailResponse<MilestoneDto> updateMilestone(
            Long projectId,
            Long milestoneId,
            MilestoneUpsertRequest request,
            String ipAddress
    );

    VisibilityPartitionedResponse<ProjectActivityDto> listProjectActivity(
            Long projectId,
            String visibilityScope,
            Integer page,
            Integer pageSize
    );

    VisibilityPartitionedResponse<DocumentDto> listDocuments(
            Long projectId,
            String search,
            String visibilityScope,
            String category,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<DocumentDto> registerDocumentMetadata(DocumentUpsertRequest request, String ipAddress);

    CrmDetailResponse<DocumentDto> uploadDocument(
            MultipartFile file,
            Long projectId,
            Long milestoneId,
            String title,
            String category,
            String version,
            VisibilityScope visibilityScope,
            String description,
            String internalNotes,
            String ipAddress
    );

    CrmDetailResponse<DocumentDto> updateDocumentVisibility(Long id, VisibilityPatchRequest request, String ipAddress);

    DocumentDownload loadDocumentDownload(Long id);

    void deleteProject(Long id, String ipAddress);

    void deleteDocument(Long id, String ipAddress);

    record DocumentDownload(Resource resource, String fileName, String mimeType) {
    }
}
