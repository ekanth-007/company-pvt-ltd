package com.friendship.service.impl;

import com.friendship.entity.ClientContact;
import com.friendship.entity.Organization;
import com.friendship.entity.User;
import com.friendship.enums.OrganizationStatus;
import com.friendship.exception.ForbiddenException;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
public class ClientOrganizationResolver {

    private final ClientContactRepository clientContactRepository;
    private final OrganizationRepository organizationRepository;
    private final UserRepository userRepository;

    public List<Organization> resolveOrganizationsForUser(Long userId) {
        User user = userRepository.findByIdAndDeletedAtIsNull(userId).orElse(null);
        if (user == null) {
            return List.of();
        }
        Map<Long, Organization> byId = new LinkedHashMap<>();
        for (ClientContact contact : clientContactRepository.findByUserId(userId)) {
            if (contact.getOrganization() != null && contact.getOrganization().getDeletedAt() == null) {
                byId.putIfAbsent(contact.getOrganization().getId(), contact.getOrganization());
            }
        }
        if (user.getEmail() != null && !user.getEmail().isBlank()) {
            for (ClientContact contact : clientContactRepository.findByEmailIgnoreCase(user.getEmail())) {
                boolean unlinkedOrSelf = contact.getUser() == null || contact.getUser().getId().equals(userId);
                if (unlinkedOrSelf && contact.getOrganization() != null && contact.getOrganization().getDeletedAt() == null) {
                    byId.putIfAbsent(contact.getOrganization().getId(), contact.getOrganization());
                }
            }
        }
        return new ArrayList<>(byId.values());
    }

    public Set<Long> resolveCurrentClientOrgIds() {
        Long userId = SecurityUtils.requireCurrentUser().getId();
        return resolveOrganizationsForUser(userId).stream()
                .map(Organization::getId)
                .collect(java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new));
    }

    public void verifyOrganizationAccess(Long organizationId) {
        if (organizationId == null) {
            throw new ForbiddenException("Organization scope is missing for this record.");
        }
        Set<Long> allowed = resolveCurrentClientOrgIds();
        if (!allowed.contains(organizationId)) {
            throw new ForbiddenException("You do not have access to records belonging to this organization.");
        }
    }

    @Transactional
    public Organization ensureOrganizationForClientUser(User user) {
        if (user == null) {
            throw new IllegalArgumentException("User is required.");
        }
        List<Organization> existing = resolveOrganizationsForUser(user.getId());
        if (!existing.isEmpty()) {
            return existing.get(0);
        }

        Organization org = new Organization();
        String baseName = user.getDepartment() != null && !user.getDepartment().isBlank()
                ? user.getDepartment().trim()
                : user.getFullName().trim();
        org.setName(baseName);
        org.setIndustry("Client Services");
        org.setStatus(OrganizationStatus.ACTIVE);
        org.setBillingEmail(user.getEmail());
        Organization savedOrg = organizationRepository.save(org);

        ClientContact contact = new ClientContact();
        contact.setOrganization(savedOrg);
        contact.setUser(user);
        contact.setFullName(user.getFullName());
        contact.setEmail(user.getEmail());
        contact.setPhone(user.getPhone());
        contact.setJobTitle(user.getJobTitle());
        contact.setDepartment(user.getDepartment());
        contact.setPrimary(true);
        clientContactRepository.save(contact);

        return savedOrg;
    }
}
