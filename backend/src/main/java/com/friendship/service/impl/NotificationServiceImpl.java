package com.friendship.service.impl;

import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.NotificationResponses.NotificationDto;
import com.friendship.dto.response.NotificationResponses.NotificationListResponse;
import com.friendship.dto.response.NotificationResponses.UnreadCountResponse;
import com.friendship.entity.ClientContact;
import com.friendship.entity.Notification;
import com.friendship.entity.NotificationSetting;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.PortalScope;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import com.friendship.exception.ForbiddenException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.AuthMapper;
import com.friendship.mapper.PortalAndSupportMapper;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.NotificationRepository;
import com.friendship.repository.NotificationSettingRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.NotificationService;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationSettingRepository notificationSettingRepository;
    private final ClientContactRepository clientContactRepository;
    private final UserRepository userRepository;
    private final PortalAndSupportMapper mapper;
    private final AuthMapper authMapper;
    private final CrmLookupHelper helper;

    @Override
    @Transactional(readOnly = true)
    public NotificationListResponse listMyNotifications(
            PortalScope scope,
            Boolean unreadOnly,
            String category,
            Integer page,
            Integer pageSize
    ) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");

        String catFilter = helper.trimToNull(category);
        Specification<Notification> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("recipient").get("id"), userId));
            if (scope != null) {
                predicates.add(cb.equal(root.get("portalScope"), scope));
            }
            if (Boolean.TRUE.equals(unreadOnly)) {
                predicates.add(cb.isFalse(root.get("read")));
            }
            if (catFilter != null && !"ALL".equalsIgnoreCase(catFilter)) {
                predicates.add(cb.equal(cb.upper(root.get("category")), catFilter.toUpperCase()));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<Notification> springPage = notificationRepository.findAll(spec, pageable);
        List<NotificationDto> items = springPage.getContent().stream()
                .map(mapper::toNotificationDto)
                .toList();

        long unreadCount = scope != null
                ? notificationRepository.countByRecipientIdAndPortalScopeAndReadFalse(userId, scope)
                : notificationRepository.countByRecipientIdAndReadFalse(userId);

        List<String> categories = scope != null
                ? notificationRepository.findDistinctCategoriesForRecipientAndScope(userId, scope)
                : notificationRepository.findDistinctCategoriesForRecipient(userId);

        return new NotificationListResponse(
                items,
                unreadCount,
                categories,
                springPage.getNumber() + 1,
                springPage.getSize(),
                springPage.getTotalElements(),
                Math.max(1, springPage.getTotalPages()),
                Instant.now(),
                Map.of("canMarkAllRead", unreadCount > 0)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public UnreadCountResponse getMyUnreadCount(PortalScope scope) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        long unreadCount = scope != null
                ? notificationRepository.countByRecipientIdAndPortalScopeAndReadFalse(userId, scope)
                : notificationRepository.countByRecipientIdAndReadFalse(userId);
        return new UnreadCountResponse(unreadCount);
    }

    @Override
    @Transactional
    public CrmDetailResponse<NotificationDto> markRead(Long id, PortalScope requiredScope) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!notification.getRecipient().getId().equals(userId)) {
            throw new ForbiddenException("You cannot modify notifications belonging to another user.");
        }
        if (requiredScope != null && notification.getPortalScope() != requiredScope) {
            throw new ForbiddenException("Notification is not available in this portal scope.");
        }
        if (!notification.isRead()) {
            notification.setRead(true);
            notification.setReadAt(Instant.now());
            notification = notificationRepository.save(notification);
        }
        return new CrmDetailResponse<>(
                mapper.toNotificationDto(notification),
                Map.of("canMarkRead", false)
        );
    }

    @Override
    @Transactional
    public Map<String, Object> markAllRead(PortalScope scope) {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        Instant now = Instant.now();
        int updated = scope != null
                ? notificationRepository.markAllReadByRecipientAndScope(userId, scope, now)
                : notificationRepository.markAllReadByRecipient(userId, now);
        return Map.of("updated", updated);
    }

    @Override
    @Transactional
    public void notifyUser(
            User recipient,
            PortalScope scope,
            String title,
            String message,
            String category,
            NotificationSeverity severity,
            String entityType,
            Long entityId,
            String relatedPath,
            String relatedLabel
    ) {
        if (recipient == null || recipient.getDeletedAt() != null || recipient.getStatus() != UserStatus.ACTIVE) {
            return;
        }
        NotificationSetting policy = notificationSettingRepository.findById(1L).orElse(null);
        boolean inAppEnabled = policy == null || policy.isEnableInAppNotifications();
        if (!inAppEnabled
                || !isPolicyEnabledForEvent(policy, scope, category, title, severity)
                || !isUserPreferenceEnabled(recipient, scope, category)) {
            return;
        }
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setPortalScope(scope != null ? scope : PortalScope.ADMIN);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setCategory(category != null && !category.isBlank() ? category.toUpperCase() : "SYSTEM");
        notification.setSeverity(severity != null ? severity : NotificationSeverity.INFO);
        notification.setRead(false);
        notification.setEntityType(entityType);
        notification.setEntityId(entityId);
        notification.setRelatedPath(relatedPath);
        notification.setRelatedLabel(relatedLabel);
        notificationRepository.save(notification);
    }

    @Override
    @Transactional
    public void notifyOrganizationClients(
            Long organizationId,
            String title,
            String message,
            String category,
            NotificationSeverity severity,
            String entityType,
            Long entityId,
            String relatedPath,
            String relatedLabel
    ) {
        if (organizationId == null) {
            return;
        }
        Set<Long> seenUserIds = new LinkedHashSet<>();
        List<ClientContact> contacts = clientContactRepository
                .findByOrganizationIdOrderByPrimaryDescCreatedAtDesc(organizationId);
        for (ClientContact contact : contacts) {
            User target = contact.getUser();
            if (target == null && contact.getEmail() != null && !contact.getEmail().isBlank()) {
                target = userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(contact.getEmail()).orElse(null);
            }
            if (target != null && seenUserIds.add(target.getId())) {
                notifyUser(target, PortalScope.CLIENT, title, message, category, severity,
                        entityType, entityId, relatedPath, relatedLabel);
            }
        }
    }

    @Override
    @Transactional
    public void notifyRoles(
            Set<RoleCode> roleCodes,
            PortalScope scope,
            String title,
            String message,
            String category,
            NotificationSeverity severity,
            String entityType,
            Long entityId,
            String relatedPath,
            String relatedLabel,
            Long excludeUserId
    ) {
        if (roleCodes == null || roleCodes.isEmpty()) {
            return;
        }
        List<User> activeUsers = userRepository.findAll((root, query, cb) -> cb.and(
                cb.isNull(root.get("deletedAt")),
                cb.equal(root.get("status"), UserStatus.ACTIVE)
        ));
        for (User user : activeUsers) {
            if (excludeUserId != null && user.getId().equals(excludeUserId)) {
                continue;
            }
            boolean matchesRole = user.getRoles().stream().anyMatch(r -> roleCodes.contains(r.getCode()));
            if (matchesRole) {
                notifyUser(user, scope, title, message, category, severity,
                        entityType, entityId, relatedPath, relatedLabel);
            }
        }
    }

    private boolean isPolicyEnabledForEvent(
            NotificationSetting policy,
            PortalScope scope,
            String category,
            String title,
            NotificationSeverity severity
    ) {
        if (policy == null || scope == PortalScope.CLIENT) {
            return true;
        }
        String cat = category != null ? category.trim().toUpperCase() : "";
        String lowerTitle = title != null ? title.toLowerCase(java.util.Locale.ROOT) : "";
        return switch (cat) {
            case "ENQUIRY" -> policy.isNotifyOnNewEnquiry();
            case "QUOTATION", "APPROVAL" -> policy.isNotifyOnQuotationApproval();
            case "SUPPORT" -> !(severity == NotificationSeverity.CRITICAL
                    || severity == NotificationSeverity.WARNING) || policy.isNotifyOnSupportEscalation();
            case "BILLING", "INVOICE" -> !lowerTitle.contains("overdue") || policy.isNotifyOnInvoiceOverdue();
            default -> true;
        };
    }

    private boolean isUserPreferenceEnabled(User recipient, PortalScope scope, String category) {
        Map<String, Boolean> prefs = authMapper.readPreferences(recipient.getPreferencesJson());
        if (prefs.isEmpty()) {
            return true;
        }
        String cat = category != null ? category.trim().toUpperCase() : "";
        if (scope == PortalScope.CLIENT) {
            return switch (cat) {
                case "MILESTONE" -> !Boolean.FALSE.equals(prefs.get("notifyMilestoneUpdates"));
                case "DELIVERABLE", "DOCUMENT" -> !Boolean.FALSE.equals(prefs.get("notifyDeliverableShared"));
                case "APPROVAL" -> !Boolean.FALSE.equals(prefs.get("notifyApprovalRequests"));
                case "BILLING", "INVOICE", "PAYMENT" -> !Boolean.FALSE.equals(prefs.get("notifyBillingUpdates"));
                case "SUPPORT" -> !Boolean.FALSE.equals(prefs.get("notifySupportReplies"));
                default -> true;
            };
        }
        if (scope == PortalScope.EMPLOYEE) {
            return switch (cat) {
                case "TASK" -> !Boolean.FALSE.equals(prefs.get("notifyTaskAssignments"));
                case "PROJECT" -> !Boolean.FALSE.equals(prefs.get("notifyProjectUpdates"));
                default -> true;
            };
        }
        return true;
    }
}
