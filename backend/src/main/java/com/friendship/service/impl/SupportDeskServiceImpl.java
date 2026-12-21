package com.friendship.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.SupportRequests.ClientTicketCreateRequest;
import com.friendship.dto.request.SupportRequests.ClientTicketReplyRequest;
import com.friendship.dto.request.SupportRequests.StaffTicketMessageRequest;
import com.friendship.dto.request.SupportRequests.SupportTicketAssignRequest;
import com.friendship.dto.request.SupportRequests.SupportTicketMetaPatchRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.SupportResponses.AdminSupportTicketDto;
import com.friendship.dto.response.SupportResponses.ClientSupportTicketDto;
import com.friendship.dto.response.SupportResponses.StaffAssigneeOptionDto;
import com.friendship.dto.response.SupportResponses.SupportQueueListResponse;
import com.friendship.dto.response.SupportResponses.SupportQueueSummaryDto;
import com.friendship.entity.Organization;
import com.friendship.entity.Project;
import com.friendship.entity.SupportTicket;
import com.friendship.entity.TicketMessage;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.enums.PriorityLevel;
import com.friendship.enums.RoleCode;
import com.friendship.enums.SupportMessageType;
import com.friendship.enums.SupportStatus;
import com.friendship.enums.UserStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.PortalAndSupportMapper;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.SupportTicketRepository;
import com.friendship.repository.TicketMessageRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.NotificationService;
import com.friendship.service.SupportDeskService;
import com.friendship.util.CodeGenerator;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SupportDeskServiceImpl implements SupportDeskService {

    private static final Set<RoleCode> SUPPORT_STAFF_ROLES = Set.of(
            RoleCode.SUPER_ADMIN,
            RoleCode.ADMIN,
            RoleCode.PROJECT_MANAGER,
            RoleCode.DEVELOPER
    );

    private final SupportTicketRepository ticketRepository;
    private final TicketMessageRepository messageRepository;
    private final OrganizationRepository organizationRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ClientOrganizationResolver orgResolver;
    private final NotificationService notificationService;
    private final PortalAndSupportMapper mapper;
    private final CrmLookupHelper helper;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientSupportTicketDto> listClientTickets(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize
    ) {
        Set<Long> allowedOrgIds = orgResolver.resolveCurrentClientOrgIds();
        if (allowedOrgIds.isEmpty()) {
            return PagedResponse.of(Page.empty(), Map.of("canCreate", false), null, Map.of());
        }

        String needle = helper.trimToNull(search);
        String upperStatus = status != null && !status.isBlank() ? status.trim().toUpperCase() : "ALL";
        String upperPriority = priority != null && !priority.isBlank() ? priority.trim().toUpperCase() : "ALL";

        List<ClientSupportTicketDto> filtered = ticketRepository
                .findByOrganizationIdInOrderByUpdatedAtDesc(List.copyOf(allowedOrgIds))
                .stream()
                .filter(t -> "ALL".equals(upperStatus) || t.getStatus().name().equals(upperStatus))
                .filter(t -> "ALL".equals(upperPriority) || t.getPriority().name().equals(upperPriority))
                .filter(t -> {
                    if (needle == null) return true;
                    String q = needle.toLowerCase();
                    return t.getTicketNumber().toLowerCase().contains(q)
                            || t.getSubject().toLowerCase().contains(q)
                            || t.getCategory().toLowerCase().contains(q)
                            || (t.getProject() != null && t.getProject().getName().toLowerCase().contains(q));
                })
                .map(t -> mapper.toClientSupportTicketDto(
                        t,
                        messageRepository.findByTicketIdAndVisibilityOrderByCreatedAtAscIdAsc(
                                t.getId(), VisibilityScope.CLIENT_VISIBLE)
                ))
                .toList();

        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "updatedAt", "desc", "updatedAt");
        int start = (int) pageable.getOffset();
        int end = Math.min(start + pageable.getPageSize(), filtered.size());
        List<ClientSupportTicketDto> slice = start >= filtered.size() ? List.of() : filtered.subList(start, end);
        Page<ClientSupportTicketDto> springPage = new PageImpl<>(slice, pageable, filtered.size());
        return PagedResponse.of(springPage, Map.of("canCreate", true), null, Map.of());
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<ClientSupportTicketDto> getClientTicket(Long id) {
        SupportTicket ticket = findTicketOrThrow(id);
        orgResolver.verifyOrganizationAccess(ticket.getOrganization().getId());
        List<TicketMessage> visibleMessages = messageRepository
                .findByTicketIdAndVisibilityOrderByCreatedAtAscIdAsc(ticket.getId(), VisibilityScope.CLIENT_VISIBLE);
        ClientSupportTicketDto dto = mapper.toClientSupportTicketDto(ticket, visibleMessages);
        return new CrmDetailResponse<>(dto, Map.of("canReply", ticket.getStatus() != SupportStatus.CLOSED));
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientSupportTicketDto> createClientTicket(
            ClientTicketCreateRequest request,
            String ipAddress
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        List<Organization> orgs = orgResolver.resolveOrganizationsForUser(userId);
        if (orgs.isEmpty()) {
            throw new ForbiddenException("Your user account is not linked to a client organization.");
        }

        Organization organization;
        if (request.organizationId() != null) {
            orgResolver.verifyOrganizationAccess(request.organizationId());
            organization = organizationRepository.findByIdAndDeletedAtIsNull(request.organizationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        } else {
            organization = orgs.get(0);
        }

        Project project = resolveClientProject(request.projectId(), orgs);
        String description = request.description().trim();
        if (project != null) {
            orgResolver.verifyOrganizationAccess(project.getOrganization().getId());
            organization = project.getOrganization();
        } else {
            String rawProjectRef = helper.trimToNull(request.projectId());
            if (rawProjectRef != null) {
                description = "Project Reference: " + rawProjectRef + "\n\n" + description;
            }
        }

        User requester = userRepository.findByIdAndDeletedAtIsNull(SecurityUtils.requireCurrentUser().getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        SupportTicket ticket = new SupportTicket();
        ticket.setTicketNumber(generateUniqueTicketNumber());
        ticket.setOrganization(organization);
        ticket.setProject(project);
        ticket.setRequester(requester);
        ticket.setSubject(request.subject().trim());
        ticket.setCategory(helper.firstNonBlank(request.category(), "GENERAL").toUpperCase());
        ticket.setDescription(description);
        ticket.setPriority(request.priority() != null ? request.priority() : PriorityLevel.MEDIUM);
        ticket.setStatus(SupportStatus.OPEN);

        SupportTicket saved = ticketRepository.save(ticket);

        TicketMessage initialMessage = new TicketMessage();
        initialMessage.setTicket(saved);
        initialMessage.setAuthor(requester);
        initialMessage.setAuthorName(requester.getFullName());
        initialMessage.setAuthorRole(RoleCode.CLIENT.name());
        initialMessage.setMessageType(SupportMessageType.CLIENT_REPLY);
        initialMessage.setVisibility(VisibilityScope.CLIENT_VISIBLE);
        initialMessage.setBody(description);
        messageRepository.save(initialMessage);

        helper.audit("SUPPORT_TICKET_CREATED", "SUPPORT_TICKET", saved.getId(), ipAddress);

        NotificationSeverity severity = saved.getPriority() == PriorityLevel.URGENT || saved.getPriority() == PriorityLevel.HIGH
                ? NotificationSeverity.WARNING
                : NotificationSeverity.INFO;
        notificationService.notifyRoles(
                Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.PROJECT_MANAGER),
                PortalScope.ADMIN,
                "New client support ticket: " + saved.getTicketNumber(),
                organization.getName() + " opened [" + saved.getPriority().name() + "] " + saved.getSubject(),
                "SUPPORT",
                severity,
                "SUPPORT_TICKET",
                saved.getId(),
                "/admin/support/" + saved.getId(),
                "Open support ticket",
                requester.getId()
        );

        ClientSupportTicketDto dto = mapper.toClientSupportTicketDto(saved, List.of(initialMessage));
        return new CrmDetailResponse<>(dto, Map.of("canReply", true));
    }

    @Override
    @Transactional
    public Map<String, Object> replyClientTicket(Long id, ClientTicketReplyRequest request, String ipAddress) {
        SupportTicket ticket = findTicketOrThrow(id);
        orgResolver.verifyOrganizationAccess(ticket.getOrganization().getId());

        if (ticket.getStatus() == SupportStatus.CLOSED) {
            throw new BusinessRuleException("TICKET_CLOSED", "Cannot reply to a closed support ticket.");
        }

        User actor = userRepository.findByIdAndDeletedAtIsNull(SecurityUtils.requireCurrentUser().getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        TicketMessage msg = new TicketMessage();
        msg.setTicket(ticket);
        msg.setAuthor(actor);
        msg.setAuthorName(actor.getFullName());
        msg.setAuthorRole(RoleCode.CLIENT.name());
        msg.setMessageType(SupportMessageType.CLIENT_REPLY);
        msg.setVisibility(VisibilityScope.CLIENT_VISIBLE);
        msg.setBody(request.message().trim());
        TicketMessage savedMsg = messageRepository.save(msg);

        if (ticket.getStatus() == SupportStatus.WAITING_FOR_CLIENT
                || ticket.getStatus() == SupportStatus.WAITING_ON_CLIENT
                || ticket.getStatus() == SupportStatus.RESOLVED) {
            ticket.setStatus(SupportStatus.OPEN);
            ticket = ticketRepository.save(ticket);
        }

        helper.audit("SUPPORT_CLIENT_REPLY", "SUPPORT_TICKET", ticket.getId(), ipAddress);

        if (ticket.getAssignee() != null) {
            notificationService.notifyUser(
                    ticket.getAssignee(),
                    PortalScope.ADMIN,
                    "Client reply on " + ticket.getTicketNumber(),
                    actor.getFullName() + " replied to " + ticket.getSubject(),
                    "SUPPORT",
                    NotificationSeverity.INFO,
                    "SUPPORT_TICKET",
                    ticket.getId(),
                    "/admin/support/" + ticket.getId(),
                    "View ticket"
            );
        } else {
            notificationService.notifyRoles(
                    Set.of(RoleCode.SUPER_ADMIN, RoleCode.ADMIN, RoleCode.PROJECT_MANAGER),
                    PortalScope.ADMIN,
                    "Client reply on " + ticket.getTicketNumber(),
                    actor.getFullName() + " replied to " + ticket.getSubject(),
                    "SUPPORT",
                    NotificationSeverity.INFO,
                    "SUPPORT_TICKET",
                    ticket.getId(),
                    "/admin/support/" + ticket.getId(),
                    "View ticket",
                    actor.getId()
            );
        }

        List<TicketMessage> visibleMessages = messageRepository
                .findByTicketIdAndVisibilityOrderByCreatedAtAscIdAsc(ticket.getId(), VisibilityScope.CLIENT_VISIBLE);
        ClientSupportTicketDto dto = mapper.toClientSupportTicketDto(ticket, visibleMessages);
        return Map.of(
                "item", dto,
                "reply", dto.messages().stream()
                        .filter(m -> m.id().equals(savedMsg.getId()))
                        .findFirst()
                        .orElse(dto.messages().get(dto.messages().size() - 1))
        );
    }

    @Override
    @Transactional(readOnly = true)
    public SupportQueueListResponse listStaffTickets(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "updatedAt", "desc", "updatedAt");
        Specification<SupportTicket> spec = buildStaffSpecification(search, status, priority);
        Page<SupportTicket> springPage = ticketRepository.findAll(spec, pageable);

        boolean canWrite = SecurityUtils.hasAuthority("support:write");
        List<StaffAssigneeOptionDto> staffDirectory = loadStaffDirectory();

        List<AdminSupportTicketDto> items = springPage.getContent().stream()
                .map(t -> mapper.toAdminSupportTicketDto(
                        t,
                        messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(t.getId()),
                        staffDirectory,
                        canWrite
                ))
                .toList();

        SupportQueueSummaryDto summary = new SupportQueueSummaryDto(
                ticketRepository.count(),
                ticketRepository.countByStatus(SupportStatus.OPEN),
                ticketRepository.countByPriority(PriorityLevel.URGENT),
                ticketRepository.countByAssigneeIsNull()
        );

        return new SupportQueueListResponse(
                items,
                summary,
                staffDirectory,
                springPage.getNumber() + 1,
                springPage.getSize(),
                springPage.getTotalElements(),
                Math.max(1, springPage.getTotalPages())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getStaffTicket(Long id) {
        SupportTicket ticket = findTicketOrThrow(id);
        boolean canWrite = SecurityUtils.hasAuthority("support:write");
        List<StaffAssigneeOptionDto> staffDirectory = loadStaffDirectory();
        AdminSupportTicketDto dto = mapper.toAdminSupportTicketDto(
                ticket,
                messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(ticket.getId()),
                staffDirectory,
                canWrite
        );
        return Map.of(
                "item", dto,
                "staffDirectory", staffDirectory
        );
    }

    @Override
    @Transactional
    public Map<String, Object> postStaffMessage(Long id, StaffTicketMessageRequest request, String ipAddress) {
        SupportTicket ticket = findTicketOrThrow(id);
        VisibilityScope resolvedVisibility = request.messageType() == SupportMessageType.INTERNAL_NOTE
                ? VisibilityScope.INTERNAL_ONLY
                : VisibilityScope.CLIENT_VISIBLE;

        if (resolvedVisibility == VisibilityScope.CLIENT_VISIBLE && ticket.getStatus() == SupportStatus.CLOSED) {
            throw new BusinessRuleException("TICKET_CLOSED", "Cannot post a client reply to a closed ticket.");
        }

        User actor = userRepository.findByIdAndDeletedAtIsNull(SecurityUtils.requireCurrentUser().getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        String actorRole = actor.getRoles().isEmpty()
                ? "STAFF"
                : actor.getRoles().iterator().next().getCode().name();

        TicketMessage msg = new TicketMessage();
        msg.setTicket(ticket);
        msg.setAuthor(actor);
        msg.setAuthorName(actor.getFullName());
        msg.setAuthorRole(actorRole);
        msg.setMessageType(request.messageType());
        msg.setVisibility(resolvedVisibility);
        msg.setBody(request.message().trim());
        TicketMessage savedMsg = messageRepository.save(msg);

        ticket = ticketRepository.save(ticket);
        helper.audit("SUPPORT_STAFF_" + request.messageType().name(), "SUPPORT_TICKET", ticket.getId(), ipAddress);

        // Only notify client when posting CLIENT_VISIBLE replies — NEVER on INTERNAL_NOTE
        if (resolvedVisibility == VisibilityScope.CLIENT_VISIBLE) {
            notificationService.notifyOrganizationClients(
                    ticket.getOrganization().getId(),
                    "Support update on " + ticket.getTicketNumber(),
                    actor.getFullName() + " replied: " + truncate(savedMsg.getBody(), 120),
                    "SUPPORT",
                    NotificationSeverity.INFO,
                    "SUPPORT_TICKET",
                    ticket.getId(),
                    "/client/support/" + ticket.getId(),
                    "View ticket"
            );
        }

        List<StaffAssigneeOptionDto> staffDirectory = loadStaffDirectory();
        AdminSupportTicketDto dto = mapper.toAdminSupportTicketDto(
                ticket,
                messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(ticket.getId()),
                staffDirectory,
                SecurityUtils.hasAuthority("support:write")
        );

        return Map.of(
                "item", dto,
                "entry", Map.of(
                        "id", savedMsg.getId(),
                        "messageType", savedMsg.getMessageType().name(),
                        "visibility", savedMsg.getVisibility().name(),
                        "body", savedMsg.getBody()
                ),
                "message", resolvedVisibility == VisibilityScope.CLIENT_VISIBLE
                        ? "Client-visible reply posted."
                        : "Internal staff note recorded."
        );
    }

    @Override
    @Transactional
    public Map<String, Object> updateTicketMeta(Long id, SupportTicketMetaPatchRequest request, String ipAddress) {
        SupportTicket ticket = findTicketOrThrow(id);
        if (request.status() != null) {
            ticket.setStatus(request.status());
        }
        if (request.priority() != null) {
            ticket.setPriority(request.priority());
        }
        SupportTicket saved = ticketRepository.save(ticket);
        helper.audit("SUPPORT_TICKET_UPDATED", "SUPPORT_TICKET", saved.getId(), ipAddress);

        if (saved.getStatus() == SupportStatus.RESOLVED || saved.getStatus() == SupportStatus.CLOSED
                || saved.getStatus() == SupportStatus.WAITING_ON_CLIENT
                || saved.getStatus() == SupportStatus.WAITING_FOR_CLIENT) {
            notificationService.notifyOrganizationClients(
                    saved.getOrganization().getId(),
                    "Ticket " + saved.getTicketNumber() + " status updated",
                    "Status is now " + saved.getStatus().name() + " for: " + saved.getSubject(),
                    "SUPPORT",
                    NotificationSeverity.INFO,
                    "SUPPORT_TICKET",
                    saved.getId(),
                    "/client/support/" + saved.getId(),
                    "View ticket"
            );
        }

        List<StaffAssigneeOptionDto> staffDirectory = loadStaffDirectory();
        AdminSupportTicketDto dto = mapper.toAdminSupportTicketDto(
                saved,
                messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(saved.getId()),
                staffDirectory,
                SecurityUtils.hasAuthority("support:write")
        );
        return Map.of(
                "item", dto,
                "message", "Support ticket updated."
        );
    }

    @Override
    @Transactional
    public Map<String, Object> assignTicket(Long id, SupportTicketAssignRequest request, String ipAddress) {
        SupportTicket ticket = findTicketOrThrow(id);
        User assignee = userRepository.findByIdAndDeletedAtIsNull(request.assigneeId())
                .orElseThrow(() -> new ResourceNotFoundException("Assignee user not found."));
        boolean eligibleStaff = assignee.getRoles().stream()
                .anyMatch(r -> SUPPORT_STAFF_ROLES.contains(r.getCode()));
        if (!eligibleStaff) {
            throw new BusinessRuleException("INVALID_SUPPORT_ASSIGNEE", "Support tickets can only be assigned to internal staff.");
        }

        ticket.setAssignee(assignee);
        if (ticket.getStatus() == SupportStatus.OPEN) {
            ticket.setStatus(SupportStatus.IN_PROGRESS);
        }
        SupportTicket saved = ticketRepository.save(ticket);

        String note = helper.trimToNull(request.assignmentNote());
        if (note != null) {
            User actor = userRepository.findByIdAndDeletedAtIsNull(SecurityUtils.requireCurrentUser().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found."));
            String actorRole = actor.getRoles().isEmpty()
                    ? "STAFF"
                    : actor.getRoles().iterator().next().getCode().name();
            TicketMessage internalNote = new TicketMessage();
            internalNote.setTicket(saved);
            internalNote.setAuthor(actor);
            internalNote.setAuthorName(actor.getFullName());
            internalNote.setAuthorRole(actorRole);
            internalNote.setMessageType(SupportMessageType.INTERNAL_NOTE);
            internalNote.setVisibility(VisibilityScope.INTERNAL_ONLY);
            internalNote.setBody("Assigned to " + assignee.getFullName() + ": " + note);
            messageRepository.save(internalNote);
        }

        helper.audit("SUPPORT_TICKET_ASSIGNED", "SUPPORT_TICKET", saved.getId(), ipAddress);

        notificationService.notifyUser(
                assignee,
                PortalScope.ADMIN,
                "Support ticket assigned: " + saved.getTicketNumber(),
                "[" + saved.getPriority().name() + "] " + saved.getSubject(),
                "SUPPORT",
                saved.getPriority() == PriorityLevel.URGENT ? NotificationSeverity.WARNING : NotificationSeverity.INFO,
                "SUPPORT_TICKET",
                saved.getId(),
                "/admin/support/" + saved.getId(),
                "Inspect ticket"
        );

        List<StaffAssigneeOptionDto> staffDirectory = loadStaffDirectory();
        AdminSupportTicketDto dto = mapper.toAdminSupportTicketDto(
                saved,
                messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(saved.getId()),
                staffDirectory,
                SecurityUtils.hasAuthority("support:write")
        );
        return Map.of(
                "item", dto,
                "message", "Ticket assigned to " + assignee.getFullName() + "."
        );
    }

    @Override
    @Transactional
    public void deleteTicket(Long id, String ipAddress) {
        SupportTicket ticket = findTicketOrThrow(id);
        ticketRepository.delete(ticket);
        helper.audit("SUPPORT_TICKET_DELETED", "SUPPORT_TICKET", id, ipAddress);
    }

    private SupportTicket findTicketOrThrow(Long id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Support ticket not found."));
    }

    private Specification<SupportTicket> buildStaffSpecification(String search, String status, String priority) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), SupportStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            if (priority != null && !priority.isBlank() && !"ALL".equalsIgnoreCase(priority)) {
                try {
                    predicates.add(cb.equal(root.get("priority"), PriorityLevel.valueOf(priority.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("ticketNumber")), pattern),
                        cb.like(cb.lower(root.get("subject")), pattern),
                        cb.like(cb.lower(root.get("category")), pattern),
                        cb.like(cb.lower(root.get("organization").get("name")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private List<StaffAssigneeOptionDto> loadStaffDirectory() {
        return userRepository.findAll((root, query, cb) -> cb.and(
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("status"), UserStatus.ACTIVE)
                )).stream()
                .filter(u -> u.getRoles().stream().anyMatch(r -> SUPPORT_STAFF_ROLES.contains(r.getCode())))
                .sorted(Comparator.comparing(User::getFullName, String.CASE_INSENSITIVE_ORDER))
                .map(u -> new StaffAssigneeOptionDto(
                        u.getId(),
                        u.getFullName(),
                        u.getRoles().isEmpty() ? "Staff" : u.getRoles().iterator().next().getName()
                ))
                .toList();
    }

    private Project resolveClientProject(String rawRef, List<Organization> organizations) {
        String trimmed = helper.trimToNull(rawRef);
        if (trimmed == null) {
            return null;
        }
        if (trimmed.length() <= 18 && trimmed.chars().allMatch(Character::isDigit)) {
            Project byId = projectRepository.findByIdAndDeletedAtIsNull(Long.parseLong(trimmed)).orElse(null);
            if (byId != null) {
                return byId;
            }
        }
        for (Organization org : organizations) {
            for (Project candidate : projectRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(org.getId())) {
                if ((candidate.getCode() != null && candidate.getCode().equalsIgnoreCase(trimmed))
                        || (candidate.getName() != null && candidate.getName().equalsIgnoreCase(trimmed))) {
                    return candidate;
                }
            }
        }
        return null;
    }

    private String generateUniqueTicketNumber() {
        String code = CodeGenerator.nextPrefixedCode("SUP", ticketRepository.count() + 1L);
        while (ticketRepository.existsByTicketNumberIgnoreCase(code)) {
            code = CodeGenerator.nextPrefixedCode("SUP", ticketRepository.count() + 1L);
        }
        return code;
    }

    private String truncate(String text, int maxLen) {
        if (text == null || text.length() <= maxLen) {
            return text;
        }
        return text.substring(0, maxLen) + "...";
    }
}
