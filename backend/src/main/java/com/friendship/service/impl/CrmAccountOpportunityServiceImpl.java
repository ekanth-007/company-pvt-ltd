package com.friendship.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ContactUpsertRequest;
import com.friendship.dto.request.OpportunityPatchRequest;
import com.friendship.dto.request.OpportunityUpsertRequest;
import com.friendship.dto.request.OrganizationUpsertRequest;
import com.friendship.dto.response.ContactDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.OpportunityDto;
import com.friendship.dto.response.OrganizationDto;
import com.friendship.entity.Contact;
import com.friendship.entity.Lead;
import com.friendship.entity.Opportunity;
import com.friendship.entity.OpportunityStageHistory;
import com.friendship.entity.Organization;
import com.friendship.enums.OpportunityStage;
import com.friendship.enums.OrganizationStatus;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.CrmMapper;
import com.friendship.repository.ContactRepository;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OpportunityStageHistoryRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.CrmAccountOpportunityService;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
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
public class CrmAccountOpportunityServiceImpl implements CrmAccountOpportunityService {

    private static final Set<String> ORG_SORT_FIELDS = Set.of("name", "industry", "createdAt", "updatedAt");
    private static final Set<String> CONTACT_SORT_FIELDS = Set.of("fullName", "email", "createdAt", "updatedAt");
    private static final Set<String> OPP_SORT_FIELDS = Set.of("updatedAt", "createdAt", "title", "stage", "amount", "expectedCloseDate");

    private final OrganizationRepository organizationRepository;
    private final ContactRepository contactRepository;
    private final OpportunityRepository opportunityRepository;
    private final OpportunityStageHistoryRepository stageHistoryRepository;
    private final CrmMapper crmMapper;
    private final CrmLookupHelper helper;
    private final OrganizationDeletionSupport organizationDeletionSupport;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<OrganizationDto> listOrganizations(
            String search,
            String status,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir != null ? sortDir : "asc", "name", ORG_SORT_FIELDS);
        Specification<Organization> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("industry")), pattern),
                        cb.like(cb.lower(root.get("location")), pattern)
                ));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), OrganizationStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<OrganizationDto> result = organizationRepository.findAll(spec, pageable)
                .map(org -> crmMapper.toOrganizationDto(org, List.of(), List.of()));
        boolean writable = SecurityUtils.hasAuthority("crm:write") || SecurityUtils.hasAuthority("clients:write");
        return PagedResponse.of(result, Map.of(
                "canCreate", writable,
                "canUpdate", writable,
                "canExport", false,
                "canLogActivity", SecurityUtils.hasAuthority("crm:write")
        ));
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<OrganizationDto> getOrganization(Long id) {
        Organization org = organizationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        List<Contact> contacts = contactRepository.findByOrganizationIdAndDeletedAtIsNullOrderByCreatedAtDesc(id);
        List<Opportunity> opps = opportunityRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(id);
        boolean writable = SecurityUtils.hasAuthority("crm:write") || SecurityUtils.hasAuthority("clients:write");
        return new CrmDetailResponse<>(
                crmMapper.toOrganizationDto(org, contacts, opps),
                Map.of(
                        "canCreate", writable,
                        "canUpdate", writable,
                        "canExport", false,
                        "canLogActivity", SecurityUtils.hasAuthority("crm:write")
                )
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<OrganizationDto> createOrganization(OrganizationUpsertRequest request, String ipAddress) {
        Organization org = new Organization();
        applyOrganizationFields(org, request);
        Organization saved = organizationRepository.save(org);
        helper.audit("CRM_ORGANIZATION_CREATED", "ORGANIZATION", saved.getId(), ipAddress);
        return new CrmDetailResponse<>(
                crmMapper.toOrganizationDto(saved, List.of(), List.of()),
                helper.crmCapabilities(true, true, false, null)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<OrganizationDto> updateOrganization(Long id, OrganizationUpsertRequest request, String ipAddress) {
        Organization org = organizationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        applyOrganizationFields(org, request);
        Organization saved = organizationRepository.save(org);
        helper.audit("CRM_ORGANIZATION_UPDATED", "ORGANIZATION", saved.getId(), ipAddress);
        List<Contact> contacts = contactRepository.findByOrganizationIdAndDeletedAtIsNullOrderByCreatedAtDesc(id);
        List<Opportunity> opps = opportunityRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(id);
        return new CrmDetailResponse<>(
                crmMapper.toOrganizationDto(saved, contacts, opps),
                helper.crmCapabilities(true, true, false, null)
        );
    }

    private void applyOrganizationFields(Organization org, OrganizationUpsertRequest request) {
        org.setName(request.name().trim());
        org.setIndustry(request.industry().trim());
        org.setStatus(request.status() != null ? request.status() : (org.getStatus() != null ? org.getStatus() : OrganizationStatus.ACTIVE));
        org.setWebsite(helper.trimToNull(request.website()));
        org.setLocation(helper.trimToNull(request.location()));
        org.setSizeTier(helper.firstNonBlank(request.sizeTier(), request.size()));
        if (request.accountOwnerId() != null || request.accountOwner() != null) {
            org.setAccountOwner(helper.resolveOwner(request.accountOwnerId(), request.accountOwner(), false));
        } else if (org.getAccountOwner() == null) {
            org.setAccountOwner(helper.getCurrentActorOrNull());
        }
        org.setBillingEmail(helper.trimToNull(request.billingEmail()));
        org.setTaxId(helper.trimToNull(request.taxId()));
        org.setNotes(helper.trimToNull(request.notes()));
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ContactDto> listContacts(
            String search,
            Long organizationId,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir, "createdAt", CONTACT_SORT_FIELDS);
        Specification<Contact> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (organizationId != null) {
                predicates.add(cb.equal(root.get("organization").get("id"), organizationId));
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("fullName")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern),
                        cb.like(cb.lower(root.get("jobTitle")), pattern),
                        cb.like(cb.lower(root.get("phone")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<ContactDto> result = contactRepository.findAll(spec, pageable)
                .map(c -> crmMapper.toContactDto(c, false));
        return PagedResponse.of(result, helper.crmCapabilities(true, true, false, null));
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<ContactDto> getContact(Long id) {
        Contact contact = contactRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact not found."));
        return new CrmDetailResponse<>(
                crmMapper.toContactDto(contact, true),
                helper.crmCapabilities(true, true, false, null)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<ContactDto> createContact(ContactUpsertRequest request, String ipAddress) {
        Contact contact = new Contact();
        applyContactFields(contact, request);
        Contact saved = contactRepository.save(contact);
        helper.audit("CRM_CONTACT_CREATED", "CONTACT", saved.getId(), ipAddress);
        return new CrmDetailResponse<>(
                crmMapper.toContactDto(saved, true),
                helper.crmCapabilities(true, true, false, null)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<ContactDto> updateContact(Long id, ContactUpsertRequest request, String ipAddress) {
        Contact contact = contactRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact not found."));
        applyContactFields(contact, request);
        Contact saved = contactRepository.save(contact);
        helper.audit("CRM_CONTACT_UPDATED", "CONTACT", saved.getId(), ipAddress);
        return new CrmDetailResponse<>(
                crmMapper.toContactDto(saved, true),
                helper.crmCapabilities(true, true, false, null)
        );
    }

    private void applyContactFields(Contact contact, ContactUpsertRequest request) {
        contact.setOrganization(helper.resolveOrganization(request.organizationId(), request.organizationName()));
        contact.setFullName(request.fullName().trim());
        contact.setEmail(request.email().trim().toLowerCase());
        contact.setPhone(helper.trimToNull(request.phone()));
        contact.setJobTitle(helper.trimToNull(request.jobTitle()));
        contact.setNotes(helper.trimToNull(request.notes()));
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<OpportunityDto> listOpportunities(
            String search,
            String stage,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir, "updatedAt", OPP_SORT_FIELDS);
        Specification<Opportunity> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (stage != null && !stage.isBlank() && !"ALL".equalsIgnoreCase(stage)) {
                try {
                    predicates.add(cb.equal(root.get("stage"), OpportunityStage.valueOf(stage.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("serviceInterest")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<OpportunityDto> result = opportunityRepository.findAll(spec, pageable)
                .map(opp -> crmMapper.toOpportunityDto(opp, List.of()));

        Map<String, Object> summary = buildPipelineSummary();
        boolean writable = SecurityUtils.hasAuthority("crm:write");
        return PagedResponse.of(
                result,
                Map.of("canCreate", writable, "canMoveStage", writable, "canEdit", writable),
                summary,
                null
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<OpportunityDto> getOpportunity(Long id) {
        Opportunity opp = opportunityRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Opportunity not found."));
        List<OpportunityStageHistory> history = stageHistoryRepository.findByOpportunityIdOrderByChangedAtDescIdDesc(id);
        boolean writable = SecurityUtils.hasAuthority("crm:write");
        return new CrmDetailResponse<>(
                crmMapper.toOpportunityDto(opp, history),
                Map.of("canCreate", writable, "canMoveStage", writable, "canEdit", writable)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<OpportunityDto> createOpportunity(OpportunityUpsertRequest request, String ipAddress) {
        Organization org = helper.resolveOrganization(request.organizationId(), request.organizationName());
        Contact contact = helper.resolveContact(request.contactId());
        Lead lead = helper.resolveLead(request.leadId());
        OpportunityStage initialStage = request.stage() != null ? request.stage() : OpportunityStage.NEW;
        BigDecimal resolvedAmount = request.value() != null ? request.value() : request.amount();

        Opportunity opp = new Opportunity();
        opp.setOrganization(org);
        opp.setContact(contact);
        opp.setLead(lead);
        opp.setOwner(helper.resolveOwner(request.ownerId(), request.ownerName(), true));
        opp.setTitle(request.title().trim());
        opp.setStage(initialStage);
        opp.setAmount(resolvedAmount);
        opp.setCurrency(request.currency() != null ? request.currency().trim().toUpperCase() : "INR");
        opp.setExpectedCloseDate(request.expectedCloseDate());
        opp.setServiceInterest(helper.trimToNull(request.serviceInterest()));
        opp.setNotes(helper.trimToNull(request.notes()));

        Opportunity saved = opportunityRepository.save(opp);
        OpportunityStageHistory entry = recordStageHistory(saved, initialStage, "Opportunity created.");
        helper.audit("CRM_OPPORTUNITY_CREATED", "OPPORTUNITY", saved.getId(), ipAddress);

        boolean writable = SecurityUtils.hasAuthority("crm:write");
        return new CrmDetailResponse<>(
                crmMapper.toOpportunityDto(saved, List.of(entry)),
                Map.of("canCreate", writable, "canMoveStage", writable, "canEdit", writable)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<OpportunityDto> patchOpportunity(Long id, OpportunityPatchRequest request, String ipAddress) {
        Opportunity opp = opportunityRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Opportunity not found."));

        OpportunityStage previousStage = opp.getStage();

        if (request.title() != null && !request.title().isBlank()) {
            opp.setTitle(request.title().trim());
        }
        if (request.organizationId() != null || request.organizationName() != null) {
            opp.setOrganization(helper.resolveOrganization(request.organizationId(), request.organizationName()));
        }
        if (request.contactId() != null) {
            opp.setContact(helper.resolveContact(request.contactId()));
        }
        if (request.ownerId() != null || request.ownerName() != null) {
            opp.setOwner(helper.resolveOwner(request.ownerId(), request.ownerName(), false));
        }
        if (request.value() != null || request.amount() != null) {
            opp.setAmount(request.value() != null ? request.value() : request.amount());
        }
        if (request.currency() != null && !request.currency().isBlank()) {
            opp.setCurrency(request.currency().trim().toUpperCase());
        }
        if (request.expectedCloseDate() != null) {
            opp.setExpectedCloseDate(request.expectedCloseDate());
        }
        if (request.serviceInterest() != null) {
            opp.setServiceInterest(helper.trimToNull(request.serviceInterest()));
        }
        if (request.notes() != null) {
            opp.setNotes(helper.trimToNull(request.notes()));
        }
        if (request.stage() != null) {
            opp.setStage(request.stage());
        }

        Opportunity saved = opportunityRepository.save(opp);

        if (request.stage() != null && request.stage() != previousStage) {
            String note = helper.firstNonBlank(
                    request.note(),
                    "Moved stage from " + previousStage.name() + " to " + request.stage().name() + "."
            );
            recordStageHistory(saved, request.stage(), note);
        }

        helper.audit("CRM_OPPORTUNITY_UPDATED", "OPPORTUNITY", saved.getId(), ipAddress);
        List<OpportunityStageHistory> history = stageHistoryRepository.findByOpportunityIdOrderByChangedAtDescIdDesc(saved.getId());
        boolean writable = SecurityUtils.hasAuthority("crm:write");
        return new CrmDetailResponse<>(
                crmMapper.toOpportunityDto(saved, history),
                Map.of("canCreate", writable, "canMoveStage", writable, "canEdit", writable)
        );
    }

    @Override
    @Transactional
    public void deleteOrganization(Long id, String ipAddress) {
        Organization org = organizationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found."));
        organizationDeletionSupport.deleteOrganizationPermanently(org);
        helper.audit("CRM_ORGANIZATION_DELETED", "ORGANIZATION", id, ipAddress);
    }

    @Override
    @Transactional
    public void deleteContact(Long id, String ipAddress) {
        Contact contact = contactRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contact not found."));
        contactRepository.delete(contact);
        contactRepository.flush();
        helper.audit("CRM_CONTACT_DELETED", "CONTACT", id, ipAddress);
    }

    @Override
    @Transactional
    public void deleteOpportunity(Long id, String ipAddress) {
        Opportunity opp = opportunityRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Opportunity not found."));
        opportunityRepository.delete(opp);
        opportunityRepository.flush();
        helper.audit("CRM_OPPORTUNITY_DELETED", "OPPORTUNITY", id, ipAddress);
    }

    private OpportunityStageHistory recordStageHistory(Opportunity opp, OpportunityStage stage, String note) {
        OpportunityStageHistory history = new OpportunityStageHistory();
        history.setOpportunity(opp);
        history.setStage(stage);
        history.setNote(note);
        history.setChangedBy(helper.getCurrentActorOrNull());
        history.setChangedAt(Instant.now());
        return stageHistoryRepository.save(history);
    }

    private Map<String, Object> buildPipelineSummary() {
        List<Map<String, Object>> serverTotals = new ArrayList<>();
        for (Object[] row : opportunityRepository.sumOpenPipelineByCurrency()) {
            serverTotals.add(Map.of(
                    "label", "Open Pipeline (" + row[0] + ")",
                    "currency", row[0],
                    "amount", row[1]
            ));
        }
        for (Object[] row : opportunityRepository.sumWonPipelineByCurrency()) {
            serverTotals.add(Map.of(
                    "label", "Closed Won (" + row[0] + ")",
                    "currency", row[0],
                    "amount", row[1]
            ));
        }
        return Map.of(
                "serverTotals", serverTotals,
                "note", "All pipeline totals are computed server-side grouped by currency."
        );
    }
}
