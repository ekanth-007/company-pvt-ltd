package com.friendship.service.impl;

import com.friendship.entity.Contact;
import com.friendship.entity.Enquiry;
import com.friendship.entity.Lead;
import com.friendship.entity.Opportunity;
import com.friendship.entity.Organization;
import com.friendship.entity.User;
import com.friendship.enums.CrmEntityType;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.repository.ContactRepository;
import com.friendship.repository.EnquiryRepository;
import com.friendship.repository.LeadRepository;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.AuditLogService;
import com.friendship.util.PaginationUtils;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CrmLookupHelper {

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final ContactRepository contactRepository;
    private final LeadRepository leadRepository;
    private final EnquiryRepository enquiryRepository;
    private final OpportunityRepository opportunityRepository;
    private final AuditLogService auditLogService;

    public User getCurrentActorOrNull() {
        return SecurityUtils.getCurrentUser()
                .flatMap(d -> userRepository.findByIdAndDeletedAtIsNull(d.getId()))
                .orElse(null);
    }

    public User resolveOwner(Long ownerId, String ownerNameOrEmail, boolean fallbackToCurrentUser) {
        if (ownerId != null) {
            return userRepository.findByIdAndDeletedAtIsNull(ownerId)
                    .orElseThrow(() -> new ResourceNotFoundException("Assigned user not found."));
        }
        String trimmed = trimToNull(ownerNameOrEmail);
        if (trimmed != null) {
            return userRepository.findByEmailIgnoreCaseAndDeletedAtIsNull(trimmed)
                    .or(() -> userRepository.findFirstByFullNameIgnoreCaseAndDeletedAtIsNull(trimmed))
                    .orElse(fallbackToCurrentUser ? getCurrentActorOrNull() : null);
        }
        return fallbackToCurrentUser ? getCurrentActorOrNull() : null;
    }

    public Organization resolveOrganization(Long organizationId, String organizationName) {
        if (organizationId != null) {
            return organizationRepository.findByIdAndDeletedAtIsNull(organizationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        }
        String trimmed = trimToNull(organizationName);
        if (trimmed != null) {
            return organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(trimmed).orElse(null);
        }
        return null;
    }

    public Contact resolveContact(Long contactId) {
        if (contactId == null) {
            return null;
        }
        return contactRepository.findByIdAndDeletedAtIsNull(contactId)
                .orElseThrow(() -> new ResourceNotFoundException("Contact not found."));
    }

    public Lead resolveLead(Long leadId) {
        if (leadId == null) {
            return null;
        }
        return leadRepository.findByIdAndDeletedAtIsNull(leadId)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found."));
    }

    public String resolveEntityLabel(CrmEntityType entityType, Long entityId, String explicitLabel) {
        String trimmed = trimToNull(explicitLabel);
        if (trimmed != null) {
            return trimmed;
        }
        if (entityType == null || entityId == null) {
            return null;
        }
        return switch (entityType) {
            case ENQUIRY -> enquiryRepository.findByIdAndDeletedAtIsNull(entityId)
                    .map(Enquiry::getName)
                    .orElse(null);
            case LEAD -> leadRepository.findByIdAndDeletedAtIsNull(entityId)
                    .map(Lead::getName)
                    .orElse(null);
            case CONTACT -> contactRepository.findByIdAndDeletedAtIsNull(entityId)
                    .map(Contact::getFullName)
                    .orElse(null);
            case ORGANIZATION -> organizationRepository.findByIdAndDeletedAtIsNull(entityId)
                    .map(Organization::getName)
                    .orElse(null);
            case OPPORTUNITY -> opportunityRepository.findByIdAndDeletedAtIsNull(entityId)
                    .map(Opportunity::getTitle)
                    .orElse(null);
        };
    }

    public Pageable safePageable(
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir,
            String defaultSort,
            Set<String> allowedSortFields
    ) {
        String candidate = trimToNull(sortBy);
        String resolvedSort = (candidate != null && allowedSortFields.contains(candidate))
                ? candidate
                : defaultSort;
        return PaginationUtils.toPageable(page, pageSize, resolvedSort, sortDir, defaultSort);
    }

    public Map<String, Object> crmCapabilities(boolean canCreate, boolean canUpdate, boolean canConvertFlag, String convertKey) {
        boolean writable = SecurityUtils.hasAuthority("crm:write");
        if (convertKey != null) {
            return Map.of(
                    "canCreate", canCreate && writable,
                    "canUpdate", canUpdate && writable,
                    convertKey, canConvertFlag && writable,
                    "canExport", false,
                    "canLogActivity", writable
            );
        }
        return Map.of(
                "canCreate", canCreate && writable,
                "canUpdate", canUpdate && writable,
                "canExport", false,
                "canLogActivity", writable
        );
    }

    public void audit(String action, String entityType, Long entityId, String ipAddress) {
        auditLogService.record(
                getCurrentActorOrNull(),
                action,
                entityType,
                entityId != null ? String.valueOf(entityId) : null,
                null,
                ipAddress
        );
    }

    public String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    public String firstNonBlank(String primary, String fallback) {
        String a = trimToNull(primary);
        return a != null ? a : trimToNull(fallback);
    }
}
