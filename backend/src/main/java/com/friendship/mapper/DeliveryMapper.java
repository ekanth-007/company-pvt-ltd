package com.friendship.mapper;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.MilestoneDto;
import com.friendship.dto.response.ProjectActivityDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.dto.response.ProjectDto.ProjectMemberDto;
import com.friendship.dto.response.TaskDto;
import com.friendship.dto.response.TaskDto.TaskActivityDto;
import com.friendship.dto.response.TaskDto.TaskAttachmentDto;
import com.friendship.dto.response.TaskDto.TaskCommentDto;
import com.friendship.dto.response.TaskDto.TaskReviewDto;
import com.friendship.dto.response.TeamMemberDto;
import com.friendship.dto.response.TeamMemberDto.AssignedProjectSummary;
import com.friendship.dto.response.VisibilityPartitionedResponse;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.EmployeeProfile;
import com.friendship.entity.Milestone;
import com.friendship.entity.Project;
import com.friendship.entity.ProjectActivity;
import com.friendship.entity.ProjectMember;
import com.friendship.entity.Task;
import com.friendship.entity.TaskActivity;
import com.friendship.entity.TaskAttachment;
import com.friendship.entity.TaskComment;
import com.friendship.entity.TaskReview;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.service.impl.ProjectPaymentSummaryHelper.ProjectPaymentSummary;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DeliveryMapper {

    private static final TypeReference<List<String>> STRING_LIST_TYPE = new TypeReference<>() {};
    private final ObjectMapper objectMapper;

    public ProjectDto toProjectDto(Project project, List<ProjectMember> members, boolean includeInternal) {
        return toProjectDto(project, members, includeInternal, null);
    }

    public ProjectDto toProjectDto(
            Project project,
            List<ProjectMember> members,
            boolean includeInternal,
            ProjectPaymentSummary paymentSummary
    ) {
        List<ProjectMemberDto> memberDtos = members == null
                ? List.of()
                : members.stream()
                        .map(m -> new ProjectMemberDto(
                                m.getId(),
                                m.getUser().getId(),
                                m.getUser().getFullName(),
                                m.getRoleLabel()
                        ))
                        .toList();

        ProjectPaymentSummary summary = includeInternal && paymentSummary != null
                ? paymentSummary
                : null;

        return new ProjectDto(
                project.getId(),
                project.getCode(),
                project.getName(),
                project.getOrganization().getId(),
                project.getOrganization().getId(),
                project.getOrganization().getName(),
                project.getStatus().name(),
                project.getOwner() != null ? project.getOwner().getId() : null,
                project.getOwner() != null ? project.getOwner().getFullName() : null,
                project.getStartDate(),
                project.getTargetEndDate(),
                project.getProgressPercent(),
                project.getSummary(),
                includeInternal ? project.getInternalNotes() : null,
                includeInternal ? project.getBudgetAmount() : null,
                project.getCurrency(),
                summary != null ? summary.advancePaidAmount() : null,
                summary != null ? summary.invoicePaidAmount() : null,
                summary != null ? summary.paidAmount() : null,
                summary != null ? summary.remainingAmount() : null,
                summary != null ? summary.pendingVerificationAmount() : null,
                project.getRequirementsText(),
                project.getProjectRequest() != null ? project.getProjectRequest().getId() : null,
                project.getCompletedAt(),
                project.getVerifiedBy() != null ? project.getVerifiedBy().getId() : null,
                project.getVerifiedBy() != null ? project.getVerifiedBy().getFullName() : null,
                project.getClientConfirmedAt(),
                project.getClientConfirmedBy() != null ? project.getClientConfirmedBy().getFullName() : null,
                memberDtos,
                project.getCreatedAt(),
                project.getUpdatedAt()
        );
    }

    public MilestoneDto toMilestoneDto(Milestone m, boolean includeInternal) {
        return new MilestoneDto(
                m.getId(),
                m.getProject().getId(),
                m.getTitle(),
                m.getStatus().name(),
                m.getDueDate(),
                m.getProgressPercent(),
                m.getVisibilityScope().name(),
                m.getDeliverableSummary(),
                includeInternal ? m.getInternalNotes() : null,
                m.getCreatedAt(),
                m.getUpdatedAt()
        );
    }

    public ProjectActivityDto toProjectActivityDto(ProjectActivity act) {
        return new ProjectActivityDto(
                act.getId(),
                act.getProject().getId(),
                act.getAction(),
                act.getAction().replace('_', ' '),
                act.getSummary(),
                act.getActorName() != null ? act.getActorName() : "System",
                act.getVisibilityScope().name(),
                act.getCreatedAt()
        );
    }

    public DocumentDto toDocumentDto(DocumentRecord doc, boolean includeInternal, boolean canToggleVisibility) {
        boolean hasFile = doc.getStorageKey() != null && !doc.getStorageKey().isBlank();
        return new DocumentDto(
                doc.getId(),
                doc.getProject() != null ? doc.getProject().getId() : null,
                doc.getProject() != null ? doc.getProject().getName() : "General Operations",
                doc.getProject() != null ? doc.getProject().getCode() : null,
                doc.getMilestone() != null ? doc.getMilestone().getId() : null,
                doc.getOrganization() != null ? doc.getOrganization().getId() : null,
                doc.getTitle(),
                doc.getFileName(),
                doc.getCategory(),
                doc.getVisibilityScope().name(),
                doc.getVersion(),
                doc.getMimeType(),
                doc.getFileSizeBytes(),
                doc.getFileSizeLabel() != null ? doc.getFileSizeLabel() : formatBytes(doc.getFileSizeBytes()),
                hasFile ? "/api/documents/" + doc.getId() + "/download" : null,
                doc.getUploadedBy() != null ? doc.getUploadedBy().getFullName() : "Staff Member",
                doc.getCreatedAt(),
                doc.getDescription(),
                includeInternal ? doc.getInternalNotes() : null,
                Map.of(
                        "canPreview", true,
                        "canDownload", hasFile,
                        "canToggleVisibility", canToggleVisibility
                )
        );
    }

    public TaskDto toTaskDto(
            Task task,
            List<TaskComment> comments,
            List<TaskActivity> activities,
            Map<String, Boolean> capabilities
    ) {
        return toTaskDto(task, comments, activities, List.of(), List.of(), capabilities);
    }

    public TaskDto toTaskDto(
            Task task,
            List<TaskComment> comments,
            List<TaskActivity> activities,
            List<TaskReview> reviews,
            List<TaskAttachment> attachments,
            Map<String, Boolean> capabilities
    ) {
        boolean blocked = task.getStatus() == TaskStatus.BLOCKED;
        boolean overdue = task.getDueDate() != null
                && !task.getStatus().isCompleted()
                && task.getDueDate().isBefore(LocalDate.now());

        List<TaskCommentDto> commentDtos = comments == null
                ? List.of()
                : comments.stream()
                        .map(c -> new TaskCommentDto(
                                c.getId(),
                                c.getAuthorName(),
                                c.getAuthorRole(),
                                c.getBody(),
                                c.getVisibility().name(),
                                c.getCreatedAt()
                        ))
                        .toList();

        List<TaskActivityDto> activityDtos = activities == null
                ? List.of()
                : activities.stream()
                        .map(a -> new TaskActivityDto(
                                a.getId(),
                                a.getAction(),
                                a.getSummary(),
                                a.getActorName(),
                                a.getVisibility().name(),
                                a.getCreatedAt()
                        ))
                        .toList();

        List<TaskReviewDto> reviewDtos = reviews == null
                ? List.of()
                : reviews.stream()
                        .map(r -> new TaskReviewDto(
                                r.getId(),
                                r.getDecision().name(),
                                r.getFeedback(),
                                r.getReviewer() != null ? r.getReviewer().getFullName() : null,
                                r.getSubmittedBy() != null ? r.getSubmittedBy().getFullName() : null,
                                r.getCreatedAt()
                        ))
                        .toList();

        List<TaskAttachmentDto> attachmentDtos = attachments == null
                ? List.of()
                : attachments.stream()
                        .map(att -> new TaskAttachmentDto(
                                att.getId(),
                                att.getFileName(),
                                att.getMimeType(),
                                att.getFileSizeBytes(),
                                att.getAttachmentType(),
                                att.getUploadedBy() != null ? att.getUploadedBy().getFullName() : null,
                                "/api/tasks/" + task.getId() + "/attachments/" + att.getId() + "/download",
                                att.getCreatedAt()
                        ))
                        .toList();

        return new TaskDto(
                task.getId(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus().name(),
                task.getPriority().name(),
                task.getAssignee() != null ? task.getAssignee().getId() : null,
                task.getAssignee() != null ? task.getAssignee().getFullName() : null,
                task.getProject() != null ? task.getProject().getId() : null,
                task.getProject() != null ? task.getProject().getName() : null,
                task.getMilestone() != null ? task.getMilestone().getId() : null,
                task.getStartDate(),
                task.getDueDate(),
                task.getBlockedReason(),
                blocked,
                overdue,
                task.getProgressPercent(),
                task.getReviewFeedback(),
                task.getSubmittedAt(),
                task.getReviewedAt(),
                task.getReviewer() != null ? task.getReviewer().getFullName() : null,
                reviewDtos,
                attachmentDtos,
                commentDtos,
                activityDtos,
                capabilities,
                task.getCreatedAt(),
                task.getUpdatedAt()
        );
    }

    public TeamMemberDto toTeamMemberDto(EmployeeProfile profile, List<Project> assignedProjects) {
        List<AssignedProjectSummary> projectSummaries = assignedProjects == null
                ? List.of()
                : assignedProjects.stream()
                        .map(p -> new AssignedProjectSummary(p.getId(), p.getCode(), p.getName()))
                        .toList();

        String phone = profile.getWorkPhone() != null ? profile.getWorkPhone() : profile.getUser().getPhone();
        return new TeamMemberDto(
                profile.getId(),
                profile.getUser().getId(),
                profile.getEmployeeCode(),
                profile.getUser().getFullName(),
                profile.getDesignation(),
                profile.getDesignation(),
                profile.getDepartment(),
                profile.getUser().getEmail(),
                phone,
                profile.getLocation(),
                profile.getAvailabilityStatus() != null
                        ? profile.getAvailabilityStatus().name()
                        : com.friendship.enums.AvailabilityStatus.AVAILABLE.name(),
                profile.getManager() != null ? profile.getManager().getFullName() : null,
                readSkills(profile.getSkillsJson()),
                projectSummaries,
                profile.getBio()
        );
    }

    public <T> VisibilityPartitionedResponse<T> partitionResponse(
            Page<T> springPage,
            Function<T, String> visibilityExtractor,
            Map<String, Object> filters,
            Map<String, Object> capabilities
    ) {
        List<T> all = springPage.getContent();
        return partitionListResponse(
                all,
                springPage.getNumber() + 1,
                springPage.getSize(),
                springPage.getTotalElements(),
                Math.max(springPage.getTotalPages(), 1),
                visibilityExtractor,
                filters,
                capabilities
        );
    }

    public <T> VisibilityPartitionedResponse<T> partitionListResponse(
            List<T> all,
            int page,
            int pageSize,
            long totalItems,
            int totalPages,
            Function<T, String> visibilityExtractor,
            Map<String, Object> filters,
            Map<String, Object> capabilities
    ) {
        List<T> clientVisible = all.stream()
                .filter(item -> VisibilityScope.CLIENT_VISIBLE.name().equals(visibilityExtractor.apply(item)))
                .toList();
        List<T> internalOnly = all.stream()
                .filter(item -> !VisibilityScope.CLIENT_VISIBLE.name().equals(visibilityExtractor.apply(item)))
                .toList();
        return new VisibilityPartitionedResponse<>(
                all,
                clientVisible,
                internalOnly,
                page,
                pageSize,
                totalItems,
                totalPages,
                filters,
                capabilities
        );
    }

    public List<String> readSkills(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }
        try {
            List<String> list = objectMapper.readValue(json, STRING_LIST_TYPE);
            return list != null ? list : Collections.emptyList();
        } catch (Exception ex) {
            return Collections.emptyList();
        }
    }

    public String writeSkills(List<String> skills) {
        if (skills == null) {
            return "[]";
        }
        List<String> cleaned = skills.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .toList();
        try {
            return objectMapper.writeValueAsString(cleaned);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private String formatBytes(Long bytes) {
        if (bytes == null || bytes <= 0) {
            return null;
        }
        if (bytes < 1024) {
            return bytes + " B";
        }
        if (bytes < 1024 * 1024) {
            return String.format("%.1f KB", bytes / 1024.0);
        }
        return String.format("%.2f MB", bytes / (1024.0 * 1024.0));
    }
}
