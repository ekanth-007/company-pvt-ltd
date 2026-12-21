package com.friendship.dto.response;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ClientPortalResponses {

    private ClientPortalResponses() {
    }

    public record ClientOrgSummaryDto(
            Long id,
            String name,
            String industry,
            String status,
            String location
    ) {
    }

    public record ClientDeliveryLeadDto(
            Long id,
            String name,
            String role
    ) {
    }

    public record ClientProjectSummaryDto(
            Long id,
            String code,
            String name,
            Long organizationId,
            String organizationName,
            String status,
            LocalDate startDate,
            LocalDate targetEndDate,
            int progressPercent,
            String summary,
            String visibilityScope,
            String currentMilestoneTitle,
            ClientDeliveryLeadDto deliveryLead,
            int milestonesCount,
            int completedMilestonesCount,
            int deliverablesCount,
            BigDecimal budgetAmount,
            String currency,
            BigDecimal advancePaidAmount,
            BigDecimal paidAmount,
            BigDecimal remainingAmount,
            BigDecimal pendingVerificationAmount
    ) {
    }

    public record ClientMilestoneViewDto(
            Long id,
            Long projectId,
            String title,
            String status,
            LocalDate dueDate,
            int progressPercent,
            String visibilityScope,
            String deliverableSummary
    ) {
    }

    public record ClientDocumentViewDto(
            Long id,
            Long projectId,
            String projectName,
            Long organizationId,
            Long milestoneId,
            String title,
            String fileName,
            String category,
            String version,
            String mimeType,
            String fileSizeLabel,
            String description,
            Instant sharedAt,
            String sharedBy,
            String downloadUrl,
            String visibilityScope,
            Map<String, Boolean> capabilities
    ) {
    }

    public record ClientDashboardSummaryDto(
            long activeProjectsCount,
            long completedMilestonesCount,
            long totalMilestonesCount,
            long sharedDeliverablesCount,
            long unreadNotificationsCount
    ) {
    }

    public record ClientDashboardResponse(
            List<ClientOrgSummaryDto> organizations,
            List<ClientProjectSummaryDto> projects,
            Long selectedOrganizationId,
            Long selectedProjectId,
            ClientProjectSummaryDto selectedProject,
            List<ClientMilestoneViewDto> milestones,
            List<ClientDocumentViewDto> recentDeliverables,
            ClientDashboardSummaryDto summary
    ) {
    }

    public record ClientProjectDetailResponse(
            ClientProjectSummaryDto item,
            List<ClientMilestoneViewDto> milestones,
            List<ClientDocumentViewDto> deliverables
    ) {
    }

    public record ClientProfileDto(
            Long id,
            String contactName,
            String email,
            String organizationName,
            String role,
            String accountStatus,
            String phone,
            String jobTitle,
            String timezone,
            List<ClientOrgSummaryDto> organizations,
            Map<String, Boolean> preferences,
            Map<String, Boolean> capabilities
    ) {
    }
}
