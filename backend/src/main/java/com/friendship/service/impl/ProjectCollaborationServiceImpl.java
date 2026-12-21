package com.friendship.service.impl;

import com.friendship.dto.request.CompanyWorkflowRequests.ClientFeedbackCreateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ClientFeedbackResolveRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectMessageCreateRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ClientFeedbackDto;
import com.friendship.dto.response.CompanyWorkflowResponses.ProjectMessageDto;
import com.friendship.dto.response.ProjectDto;
import com.friendship.entity.ClientFeedback;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Project;
import com.friendship.entity.ProjectActivity;
import com.friendship.entity.ProjectMember;
import com.friendship.entity.ProjectMessage;
import com.friendship.entity.Task;
import com.friendship.entity.TaskActivity;
import com.friendship.entity.User;
import com.friendship.enums.ClientFeedbackStatus;
import com.friendship.enums.ClientFeedbackType;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.RoleCode;
import com.friendship.enums.TaskStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.DeliveryMapper;
import com.friendship.repository.ClientFeedbackRepository;
import com.friendship.repository.DocumentRecordRepository;
import com.friendship.repository.ProjectActivityRepository;
import com.friendship.repository.ProjectMemberRepository;
import com.friendship.repository.ProjectMessageRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.TaskActivityRepository;
import com.friendship.repository.TaskRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.NotificationService;
import com.friendship.service.ProjectCollaborationService;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProjectCollaborationServiceImpl implements ProjectCollaborationService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectMessageRepository messageRepository;
    private final ClientFeedbackRepository feedbackRepository;
    private final DocumentRecordRepository documentRepository;
    private final ProjectActivityRepository projectActivityRepository;
    private final TaskRepository taskRepository;
    private final TaskActivityRepository taskActivityRepository;
    private final UserRepository userRepository;
    private final ClientOrganizationResolver orgResolver;
    private final NotificationService notificationService;
    private final DeliveryMapper deliveryMapper;
    private final CrmLookupHelper helper;

    @Override
    @Transactional(readOnly = true)
    public List<ProjectMessageDto> listProjectMessagesForStaff(Long projectId) {
        Project project = findActiveProject(projectId);
        verifyStaffProjectAccess(project);
        return messageRepository.findByProjectIdOrderByCreatedAtAscIdAsc(projectId).stream()
                .map(this::toMessageDto)
                .toList();
    }

    @Override
    @Transactional
    public ProjectMessageDto postProjectMessageAsStaff(
            Long projectId,
            ProjectMessageCreateRequest request,
            String ipAddress
    ) {
        Project project = findActiveProject(projectId);
        verifyStaffProjectAccess(project);

        User actor = helper.getCurrentActorOrNull();
        VisibilityScope scope = request.visibilityScope() != null
                ? request.visibilityScope()
                : VisibilityScope.CLIENT_VISIBLE;
        DocumentRecord attachment = resolveAttachment(request.attachmentDocumentId(), project);

        ProjectMessage msg = new ProjectMessage();
        msg.setProject(project);
        msg.setSender(actor);
        msg.setSenderRole(resolvePrimaryRoleName(actor, "PROJECT_MANAGER"));
        msg.setBody(request.body().trim());
        msg.setAttachmentDocument(attachment);
        msg.setVisibilityScope(scope);
        ProjectMessage saved = messageRepository.save(msg);

        helper.audit("PROJECT_MESSAGE_POSTED", "PROJECT_MESSAGE", saved.getId(), ipAddress);

        if (scope == VisibilityScope.CLIENT_VISIBLE && project.getOrganization() != null) {
            notificationService.notifyOrganizationClients(
                    project.getOrganization().getId(),
                    "New project message: " + project.getName(),
                    saved.getBody().length() > 140 ? saved.getBody().substring(0, 140) + "..." : saved.getBody(),
                    "MESSAGE",
                    NotificationSeverity.INFO,
                    "PROJECT",
                    project.getId(),
                    "/client/projects/" + project.getId(),
                    "View conversation"
            );
        }
        return toMessageDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClientFeedbackDto> listProjectFeedbackForStaff(Long projectId) {
        Project project = findActiveProject(projectId);
        verifyStaffProjectAccess(project);
        return feedbackRepository.findByProjectIdOrderByCreatedAtDescIdDesc(projectId).stream()
                .map(this::toFeedbackDto)
                .toList();
    }

    @Override
    @Transactional
    public ClientFeedbackDto resolveFeedback(
            Long feedbackId,
            ClientFeedbackResolveRequest request,
            String ipAddress
    ) {
        ClientFeedback feedback = feedbackRepository.findById(feedbackId)
                .orElseThrow(() -> new ResourceNotFoundException("Client feedback record not found."));
        Project project = feedback.getProject();
        verifyStaffProjectAccess(project);

        User actor = helper.getCurrentActorOrNull();
        feedback.setHandledBy(actor);
        feedback.setHandledAt(Instant.now());
        if (helper.trimToNull(request.resolutionNote()) != null) {
            feedback.setResolutionNote(request.resolutionNote().trim());
        }

        if (request.createRevisionTask()) {
            User assignee = request.assigneeId() != null
                    ? userRepository.findByIdAndDeletedAtIsNull(request.assigneeId())
                            .orElseThrow(() -> new ResourceNotFoundException("Revision task assignee not found."))
                    : null;
            Task revisionTask = new Task();
            revisionTask.setProject(project);
            revisionTask.setTitle(helper.firstNonBlank(request.revisionTaskTitle(),
                    "Client Revision: " + project.getCode()));
            revisionTask.setDescription(helper.firstNonBlank(request.revisionTaskDescription(),
                    feedback.getComment()));
            revisionTask.setStatus(TaskStatus.TODO);
            revisionTask.setPriority(request.priority() != null ? request.priority() : PriorityLevel.HIGH);
            revisionTask.setAssignee(assignee);
            revisionTask.setCreatedBy(actor);
            revisionTask.setDueDate(request.dueDate());
            Task savedTask = taskRepository.save(revisionTask);

            if (assignee != null && !projectMemberRepository.existsByProjectIdAndUserId(project.getId(), assignee.getId())) {
                ProjectMember member = new ProjectMember();
                member.setProject(project);
                member.setUser(assignee);
                member.setRoleLabel("Revision Contributor");
                projectMemberRepository.save(member);
            }

            TaskActivity ta = new TaskActivity();
            ta.setTask(savedTask);
            ta.setActor(actor);
            ta.setActorName(actor != null ? actor.getFullName() : "Project Manager");
            ta.setAction("CREATED_FROM_FEEDBACK");
            ta.setSummary("Revision task created from client feedback #" + feedback.getId());
            ta.setVisibility(VisibilityScope.INTERNAL_ONLY);
            taskActivityRepository.save(ta);

            if (assignee != null) {
                notificationService.notifyUser(
                        assignee,
                        PortalScope.EMPLOYEE,
                        "Revision task assigned: " + savedTask.getTitle(),
                        "Assigned client revision task for " + project.getName() + ".",
                        "TASK",
                        NotificationSeverity.WARNING,
                        "TASK",
                        savedTask.getId(),
                        "/employee/tasks/" + savedTask.getId(),
                        "Open task"
                );
            }
            feedback.setStatus(request.status() != null ? request.status() : ClientFeedbackStatus.IN_PROGRESS);
            if (helper.trimToNull(feedback.getResolutionNote()) == null) {
                feedback.setResolutionNote("Revision task #" + savedTask.getId() + " created: " + savedTask.getTitle());
            }
        } else {
            feedback.setStatus(request.status() != null ? request.status() : ClientFeedbackStatus.RESOLVED);
        }

        ClientFeedback saved = feedbackRepository.save(feedback);
        helper.audit("CLIENT_FEEDBACK_RESOLVED", "CLIENT_FEEDBACK", saved.getId(), ipAddress);

        if (project.getOrganization() != null) {
            notificationService.notifyOrganizationClients(
                    project.getOrganization().getId(),
                    "Feedback update: " + project.getName(),
                    "Your feedback status is now " + saved.getStatus().name()
                            + (saved.getResolutionNote() != null ? " — " + saved.getResolutionNote() : "."),
                    "FEEDBACK",
                    NotificationSeverity.INFO,
                    "PROJECT",
                    project.getId(),
                    "/client/projects/" + project.getId(),
                    "View project"
            );
        }
        return toFeedbackDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProjectMessageDto> listProjectMessagesForClient(Long projectId) {
        Project project = findActiveProject(projectId);
        orgResolver.verifyOrganizationAccess(project.getOrganization().getId());
        return messageRepository.findByProjectIdAndVisibilityScopeOrderByCreatedAtAscIdAsc(
                        projectId, VisibilityScope.CLIENT_VISIBLE)
                .stream()
                .map(this::toMessageDto)
                .toList();
    }

    @Override
    @Transactional
    public ProjectMessageDto postProjectMessageAsClient(
            Long projectId,
            ProjectMessageCreateRequest request,
            String ipAddress
    ) {
        Project project = findActiveProject(projectId);
        orgResolver.verifyOrganizationAccess(project.getOrganization().getId());

        User clientUser = helper.getCurrentActorOrNull();
        DocumentRecord attachment = resolveAttachment(request.attachmentDocumentId(), project);

        ProjectMessage msg = new ProjectMessage();
        msg.setProject(project);
        msg.setSender(clientUser);
        msg.setSenderRole("CLIENT");
        msg.setBody(request.body().trim());
        msg.setAttachmentDocument(attachment);
        msg.setVisibilityScope(VisibilityScope.CLIENT_VISIBLE);
        ProjectMessage saved = messageRepository.save(msg);
        helper.audit("CLIENT_PROJECT_MESSAGE", "PROJECT_MESSAGE", saved.getId(), ipAddress);

        if (project.getOwner() != null) {
            notificationService.notifyUser(
                    project.getOwner(),
                    PortalScope.ADMIN,
                    "Client message on " + project.getName(),
                    (clientUser != null ? clientUser.getFullName() : "Client") + ": "
                            + (saved.getBody().length() > 120 ? saved.getBody().substring(0, 120) + "..." : saved.getBody()),
                    "MESSAGE",
                    NotificationSeverity.INFO,
                    "PROJECT",
                    project.getId(),
                    "/admin/projects/" + project.getId(),
                    "Reply to client"
            );
        }
        return toMessageDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClientFeedbackDto> listProjectFeedbackForClient(Long projectId) {
        Project project = findActiveProject(projectId);
        orgResolver.verifyOrganizationAccess(project.getOrganization().getId());
        return feedbackRepository.findByProjectIdOrderByCreatedAtDescIdDesc(projectId).stream()
                .map(this::toFeedbackDto)
                .toList();
    }

    @Override
    @Transactional
    public ClientFeedbackDto submitFeedbackAsClient(
            Long projectId,
            ClientFeedbackCreateRequest request,
            String ipAddress
    ) {
        Project project = findActiveProject(projectId);
        orgResolver.verifyOrganizationAccess(project.getOrganization().getId());

        User clientUser = helper.getCurrentActorOrNull();
        ClientFeedbackType type = request.feedbackType() != null
                ? request.feedbackType()
                : ClientFeedbackType.GENERAL;

        ClientFeedback feedback = new ClientFeedback();
        feedback.setProject(project);
        feedback.setOrganization(project.getOrganization());
        feedback.setSubmittedBy(clientUser);
        feedback.setRating(request.rating());
        feedback.setFeedbackType(type);
        feedback.setComment(request.comment().trim());
        feedback.setStatus(ClientFeedbackStatus.OPEN);
        ClientFeedback saved = feedbackRepository.save(feedback);

        ProjectActivity act = new ProjectActivity();
        act.setProject(project);
        act.setActor(clientUser);
        act.setActorName(clientUser != null ? clientUser.getFullName() : "Client");
        act.setAction("CLIENT_FEEDBACK");
        act.setSummary("Client submitted " + type.name() + " feedback.");
        act.setVisibilityScope(VisibilityScope.CLIENT_VISIBLE);
        projectActivityRepository.save(act);

        helper.audit("CLIENT_FEEDBACK_SUBMITTED", "CLIENT_FEEDBACK", saved.getId(), ipAddress);

        String titlePrefix = type == ClientFeedbackType.REVISION_REQUEST ? "Revision requested: " : "Client feedback: ";
        if (project.getOwner() != null) {
            notificationService.notifyUser(
                    project.getOwner(),
                    PortalScope.ADMIN,
                    titlePrefix + project.getName(),
                    saved.getComment().length() > 140 ? saved.getComment().substring(0, 140) + "..." : saved.getComment(),
                    "FEEDBACK",
                    type == ClientFeedbackType.REVISION_REQUEST ? NotificationSeverity.WARNING : NotificationSeverity.INFO,
                    "PROJECT",
                    project.getId(),
                    "/admin/projects/" + project.getId(),
                    "Review feedback"
            );
        }
        return toFeedbackDto(saved);
    }

    @Override
    @Transactional
    public ProjectDto confirmProjectCompletionAsClient(Long projectId, String note, String ipAddress) {
        Project project = findActiveProject(projectId);
        orgResolver.verifyOrganizationAccess(project.getOrganization().getId());
        if (project.getStatus() != ProjectStatus.COMPLETED) {
            throw new BusinessRuleException(
                    "PROJECT_NOT_COMPLETED",
                    "Project must be marked COMPLETED before client sign-off confirmation."
            );
        }
        User clientUser = helper.getCurrentActorOrNull();
        project.setClientConfirmedAt(Instant.now());
        project.setClientConfirmedBy(clientUser);
        Project saved = projectRepository.save(project);

        ProjectActivity act = new ProjectActivity();
        act.setProject(saved);
        act.setActor(clientUser);
        act.setActorName(clientUser != null ? clientUser.getFullName() : "Client");
        act.setAction("CLIENT_COMPLETION_CONFIRMED");
        act.setSummary(helper.firstNonBlank(note, "Client confirmed final project delivery acceptance."));
        act.setVisibilityScope(VisibilityScope.CLIENT_VISIBLE);
        projectActivityRepository.save(act);

        helper.audit("CLIENT_PROJECT_CONFIRMED", "PROJECT", saved.getId(), ipAddress);

        if (saved.getOwner() != null) {
            notificationService.notifyUser(
                    saved.getOwner(),
                    PortalScope.ADMIN,
                    "Client confirmed delivery: " + saved.getName(),
                    "Client accepted final project completion for " + saved.getCode() + ".",
                    "PROJECT",
                    NotificationSeverity.SUCCESS,
                    "PROJECT",
                    saved.getId(),
                    "/admin/projects/" + saved.getId(),
                    "View project"
            );
        }
        notificationService.notifyRoles(
                Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN),
                PortalScope.ADMIN,
                "Client accepted completion: " + saved.getName(),
                "Client signed off final delivery for " + saved.getCode() + ".",
                "PROJECT",
                NotificationSeverity.SUCCESS,
                "PROJECT",
                saved.getId(),
                "/admin/projects/" + saved.getId(),
                "View project",
                saved.getOwner() != null ? saved.getOwner().getId() : null
        );
        List<ProjectMember> members = projectMemberRepository.findByProjectIdOrderByIdAsc(saved.getId());
        return deliveryMapper.toProjectDto(saved, members, false);
    }

    private Project findActiveProject(Long id) {
        return projectRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
    }

    private void verifyStaffProjectAccess(Project project) {
        if (!SecurityUtils.isProjectScopedStaffRole()) {
            return;
        }
        Long currentUserId = SecurityUtils.requireCurrentUser().getId();
        boolean isOwner = project.getOwner() != null && project.getOwner().getId().equals(currentUserId);
        boolean isMember = projectMemberRepository.existsByProjectIdAndUserId(project.getId(), currentUserId);
        if (!isOwner && !isMember) {
            throw new ForbiddenException("You do not have access to this project.");
        }
    }

    private DocumentRecord resolveAttachment(Long docId, Project project) {
        if (docId == null) {
            return null;
        }
        DocumentRecord doc = documentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment document not found."));
        if (doc.getProject() != null && !doc.getProject().getId().equals(project.getId())) {
            throw new ForbiddenException("Attachment document belongs to another project.");
        }
        return doc;
    }

    private String resolvePrimaryRoleName(User user, String fallback) {
        if (user == null || user.getRoles().isEmpty()) {
            return fallback;
        }
        return user.getRoles().iterator().next().getCode().name();
    }

    private ProjectMessageDto toMessageDto(ProjectMessage m) {
        DocumentRecord att = m.getAttachmentDocument();
        return new ProjectMessageDto(
                m.getId(),
                m.getProject().getId(),
                m.getSender() != null ? m.getSender().getId() : null,
                m.getSender() != null ? m.getSender().getFullName() : "System",
                m.getSenderRole(),
                m.getBody(),
                att != null ? att.getId() : null,
                att != null ? att.getFileName() : null,
                att != null ? "/api/documents/" + att.getId() + "/download" : null,
                m.getVisibilityScope().name(),
                m.getCreatedAt()
        );
    }

    private ClientFeedbackDto toFeedbackDto(ClientFeedback f) {
        return new ClientFeedbackDto(
                f.getId(),
                f.getProject().getId(),
                f.getProject().getName(),
                f.getOrganization().getId(),
                f.getSubmittedBy() != null ? f.getSubmittedBy().getFullName() : "Client",
                f.getRating(),
                f.getFeedbackType().name(),
                f.getComment(),
                f.getStatus().name(),
                f.getHandledBy() != null ? f.getHandledBy().getFullName() : null,
                f.getHandledAt(),
                f.getResolutionNote(),
                f.getCreatedAt()
        );
    }
}
