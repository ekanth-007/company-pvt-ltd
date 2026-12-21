package com.friendship.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CrmActivityCreateRequest;
import com.friendship.dto.request.EnquiryUpdateRequest;
import com.friendship.dto.request.LeadConvertRequest;
import com.friendship.dto.request.LeadCreateRequest;
import com.friendship.dto.request.LeadUpdateRequest;
import com.friendship.dto.response.CrmActivityDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.CrmOverviewResponse;
import com.friendship.dto.response.EnquiryConvertResponse;
import com.friendship.dto.response.EnquiryDto;
import com.friendship.dto.response.LeadConvertResponse;
import com.friendship.dto.response.LeadDto;
import com.friendship.entity.Contact;
import com.friendship.entity.CrmActivity;
import com.friendship.entity.Enquiry;
import com.friendship.entity.Lead;
import com.friendship.entity.Opportunity;
import com.friendship.entity.OpportunityStageHistory;
import com.friendship.entity.Organization;
import com.friendship.entity.User;
import com.friendship.enums.ActivityType;
import com.friendship.enums.CrmEntityType;
import com.friendship.enums.EnquiryStatus;
import com.friendship.enums.LeadStatus;
import com.friendship.enums.OpportunityStage;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PriorityLevel;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.CrmMapper;
import com.friendship.repository.ContactRepository;
import com.friendship.repository.CrmActivityRepository;
import com.friendship.repository.EnquiryRepository;
import com.friendship.repository.LeadRepository;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OpportunityStageHistoryRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.service.CrmEnquiryLeadService;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CrmEnquiryLeadServiceImpl implements CrmEnquiryLeadService {

    private static final Set<String> ENQUIRY_SORT_FIELDS = Set.of("createdAt", "updatedAt", "name", "status", "priority");
    private static final Set<String> LEAD_SORT_FIELDS = Set.of("createdAt", "updatedAt", "name", "status", "priority", "qualificationScore");

    private final EnquiryRepository enquiryRepository;
    private final LeadRepository leadRepository;
    private final ContactRepository contactRepository;
    private final OrganizationRepository organizationRepository;
    private final OpportunityRepository opportunityRepository;
    private final OpportunityStageHistoryRepository stageHistoryRepository;
    private final CrmActivityRepository activityRepository;
    private final CrmMapper crmMapper;
    private final CrmLookupHelper helper;

    @Override
    @Transactional(readOnly = true)
    public CrmOverviewResponse getOverview() {
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("enquiries", enquiryRepository.countByDeletedAtIsNull());
        counts.put("newEnquiries", enquiryRepository.countByStatusAndDeletedAtIsNull(EnquiryStatus.NEW));
        counts.put("leads", leadRepository.countByDeletedAtIsNull());
        counts.put("qualifiedLeads", leadRepository.countByStatusAndDeletedAtIsNull(LeadStatus.QUALIFIED));
        counts.put("contacts", contactRepository.countByDeletedAtIsNull());
        counts.put("organizations", organizationRepository.countByDeletedAtIsNull());
        counts.put("opportunities", opportunityRepository.countByDeletedAtIsNull());
        counts.put("activities", activityRepository.count());

        List<CrmActivityDto> recent = activityRepository
                .findAll(PageRequest.of(0, 4, Sort.by(Sort.Direction.DESC, "occurredAt")))
                .map(crmMapper::toActivityDto)
                .getContent();

        return new CrmOverviewResponse(counts, recent);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<EnquiryDto> listEnquiries(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir, "createdAt", ENQUIRY_SORT_FIELDS);
        Specification<Enquiry> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern),
                        cb.like(cb.lower(root.get("company")), pattern),
                        cb.like(cb.lower(root.get("serviceInterest")), pattern),
                        cb.like(cb.lower(root.get("referenceCode")), pattern)
                ));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), EnquiryStatus.valueOf(status.trim().toUpperCase())));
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
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<EnquiryDto> result = enquiryRepository.findAll(spec, pageable).map(crmMapper::toEnquiryDto);
        return PagedResponse.of(result, helper.crmCapabilities(false, true, true, "canConvertToLead"));
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<EnquiryDto> getEnquiry(Long id) {
        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));
        boolean canConvert = enquiry.getStatus() != EnquiryStatus.CONVERTED && enquiry.getConvertedLead() == null;
        return new CrmDetailResponse<>(
                crmMapper.toEnquiryDto(enquiry),
                helper.crmCapabilities(false, true, canConvert, "canConvertToLead")
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<EnquiryDto> updateEnquiry(Long id, EnquiryUpdateRequest request, String ipAddress) {
        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));

        if (request.status() != null) {
            if (enquiry.getStatus() == EnquiryStatus.CONVERTED && request.status() != EnquiryStatus.CONVERTED) {
                throw new BusinessRuleException("ENQUIRY_ALREADY_CONVERTED", "Converted enquiries cannot be reverted.");
            }
            enquiry.setStatus(request.status());
        }
        if (request.priority() != null) {
            enquiry.setPriority(request.priority());
        }
        if (request.ownerId() != null || request.ownerName() != null) {
            enquiry.setOwner(helper.resolveOwner(request.ownerId(), request.ownerName(), false));
        }
        if (request.notes() != null) {
            enquiry.setNotes(helper.trimToNull(request.notes()));
        }

        Enquiry saved = enquiryRepository.save(enquiry);
        helper.audit("CRM_ENQUIRY_UPDATED", "ENQUIRY", saved.getId(), ipAddress);

        boolean canConvert = saved.getStatus() != EnquiryStatus.CONVERTED && saved.getConvertedLead() == null;
        return new CrmDetailResponse<>(
                crmMapper.toEnquiryDto(saved),
                helper.crmCapabilities(false, true, canConvert, "canConvertToLead")
        );
    }

    @Override
    @Transactional
    public EnquiryConvertResponse convertEnquiryToLead(Long id, String ipAddress) {
        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));

        if (enquiry.getStatus() == EnquiryStatus.CONVERTED || enquiry.getConvertedLead() != null) {
            throw new BusinessRuleException("ALREADY_CONVERTED", "This enquiry has already been converted to a lead.");
        }

        Organization matchedOrg = enquiry.getCompany() != null
                ? organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(enquiry.getCompany()).orElse(null)
                : null;

        Lead lead = new Lead();
        lead.setOrganization(matchedOrg);
        lead.setOwner(enquiry.getOwner() != null ? enquiry.getOwner() : helper.getCurrentActorOrNull());
        lead.setName(enquiry.getName());
        lead.setEmail(enquiry.getEmail());
        lead.setPhone(enquiry.getPhone());
        lead.setCompany(enquiry.getCompany());
        lead.setServiceInterest(enquiry.getServiceInterest());
        lead.setSource("Converted Enquiry (" + enquiry.getReferenceCode() + ")");
        lead.setStatus(LeadStatus.NEW);
        lead.setPriority(enquiry.getPriority());
        lead.setTimeline(enquiry.getTimeline());
        StringBuilder notesBuilder = new StringBuilder();
        if (helper.trimToNull(enquiry.getNotes()) != null) {
            notesBuilder.append(enquiry.getNotes().trim());
        }
        if (helper.trimToNull(enquiry.getMessage()) != null
                && (notesBuilder.isEmpty() || !notesBuilder.toString().contains(enquiry.getMessage().trim()))) {
            if (!notesBuilder.isEmpty()) notesBuilder.append("\n\nEnquiry message: ");
            notesBuilder.append(enquiry.getMessage().trim());
        }
        if (helper.trimToNull(enquiry.getBudgetRange()) != null) {
            if (!notesBuilder.isEmpty()) notesBuilder.append("\n");
            notesBuilder.append("Budget range: ").append(enquiry.getBudgetRange().trim());
        }
        lead.setQualificationNotes(helper.trimToNull(notesBuilder.toString()));
        Lead savedLead = leadRepository.save(lead);

        enquiry.setStatus(EnquiryStatus.CONVERTED);
        enquiry.setConvertedLead(savedLead);
        Enquiry savedEnquiry = enquiryRepository.save(enquiry);

        logInternalActivity(
                ActivityType.NOTE,
                "Converted enquiry " + savedEnquiry.getReferenceCode() + " to lead #" + savedLead.getId(),
                "Created lead for " + savedLead.getName()
                        + (savedLead.getCompany() != null ? " (" + savedLead.getCompany() + ")" : "") + ".",
                CrmEntityType.ENQUIRY,
                savedEnquiry.getId(),
                savedEnquiry.getName(),
                savedLead.getOwner()
        );
        helper.audit("CRM_ENQUIRY_CONVERTED", "ENQUIRY", savedEnquiry.getId(), ipAddress);

        return new EnquiryConvertResponse(
                crmMapper.toEnquiryDto(savedEnquiry),
                crmMapper.toLeadDto(savedLead),
                "Enquiry converted to lead successfully."
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<LeadDto> listLeads(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir, "createdAt", LEAD_SORT_FIELDS);
        Specification<Lead> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("email")), pattern),
                        cb.like(cb.lower(root.get("company")), pattern),
                        cb.like(cb.lower(root.get("serviceInterest")), pattern)
                ));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), LeadStatus.valueOf(status.trim().toUpperCase())));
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
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<LeadDto> result = leadRepository.findAll(spec, pageable).map(crmMapper::toLeadDto);
        return PagedResponse.of(result, helper.crmCapabilities(true, true, true, "canConvert"));
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<LeadDto> getLead(Long id) {
        Lead lead = leadRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found."));
        boolean canConvert = lead.getStatus() != LeadStatus.CONVERTED;
        return new CrmDetailResponse<>(
                crmMapper.toLeadDto(lead),
                helper.crmCapabilities(true, true, canConvert, "canConvert")
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<LeadDto> createLead(LeadCreateRequest request, String ipAddress) {
        String company = helper.trimToNull(request.company());
        Organization org = company != null
                ? organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(company).orElse(null)
                : null;

        Lead lead = new Lead();
        lead.setOrganization(org);
        lead.setOwner(helper.resolveOwner(request.ownerId(), request.ownerName(), true));
        lead.setName(request.name().trim());
        lead.setEmail(request.email().trim().toLowerCase());
        lead.setPhone(helper.trimToNull(request.phone()));
        lead.setCompany(company);
        lead.setServiceInterest(request.serviceInterest().trim());
        lead.setSource(helper.firstNonBlank(request.source(), "Manual Entry"));
        lead.setStatus(request.status() != null ? request.status() : LeadStatus.NEW);
        lead.setPriority(request.priority() != null ? request.priority() : PriorityLevel.MEDIUM);
        lead.setQualificationScore(request.qualificationScore());
        lead.setTimeline(helper.trimToNull(request.timeline()));
        lead.setQualificationNotes(helper.trimToNull(request.qualificationNotes()));

        Lead saved = leadRepository.save(lead);
        helper.audit("CRM_LEAD_CREATED", "LEAD", saved.getId(), ipAddress);

        return new CrmDetailResponse<>(
                crmMapper.toLeadDto(saved),
                helper.crmCapabilities(true, true, saved.getStatus() != LeadStatus.CONVERTED, "canConvert")
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<LeadDto> updateLead(Long id, LeadUpdateRequest request, String ipAddress) {
        Lead lead = leadRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found."));

        if (request.name() != null && !request.name().isBlank()) {
            lead.setName(request.name().trim());
        }
        if (request.email() != null && !request.email().isBlank()) {
            lead.setEmail(request.email().trim().toLowerCase());
        }
        if (request.phone() != null) {
            lead.setPhone(helper.trimToNull(request.phone()));
        }
        if (request.company() != null) {
            String company = helper.trimToNull(request.company());
            lead.setCompany(company);
            lead.setOrganization(company != null
                    ? organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(company).orElse(null)
                    : null);
        }
        if (request.serviceInterest() != null && !request.serviceInterest().isBlank()) {
            lead.setServiceInterest(request.serviceInterest().trim());
        }
        if (request.source() != null) {
            lead.setSource(helper.trimToNull(request.source()));
        }
        if (request.status() != null) {
            lead.setStatus(request.status());
        }
        if (request.priority() != null) {
            lead.setPriority(request.priority());
        }
        if (request.ownerId() != null || request.ownerName() != null) {
            lead.setOwner(helper.resolveOwner(request.ownerId(), request.ownerName(), false));
        }
        if (request.qualificationScore() != null) {
            lead.setQualificationScore(request.qualificationScore());
        }
        if (request.timeline() != null) {
            lead.setTimeline(helper.trimToNull(request.timeline()));
        }
        if (request.qualificationNotes() != null) {
            lead.setQualificationNotes(helper.trimToNull(request.qualificationNotes()));
        }

        Lead saved = leadRepository.save(lead);
        helper.audit("CRM_LEAD_UPDATED", "LEAD", saved.getId(), ipAddress);

        return new CrmDetailResponse<>(
                crmMapper.toLeadDto(saved),
                helper.crmCapabilities(true, true, saved.getStatus() != LeadStatus.CONVERTED, "canConvert")
        );
    }

    @Override
    @Transactional
    public LeadConvertResponse convertLead(Long id, LeadConvertRequest request, String ipAddress) {
        Lead lead = leadRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found."));

        if (lead.getStatus() == LeadStatus.CONVERTED) {
            throw new BusinessRuleException("ALREADY_CONVERTED", "This lead has already been converted.");
        }

        Organization org = lead.getOrganization();
        if (org == null && lead.getCompany() != null && !lead.getCompany().isBlank()) {
            org = organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(lead.getCompany())
                    .orElseGet(() -> {
                        Organization newOrg = new Organization();
                        newOrg.setName(lead.getCompany().trim());
                        newOrg.setIndustry("Technology Services");
                        newOrg.setStatus(OrganizationStatus.ACTIVE);
                        newOrg.setAccountOwner(lead.getOwner() != null ? lead.getOwner() : helper.getCurrentActorOrNull());
                        newOrg.setNotes("Created during conversion of lead #" + lead.getId() + ".");
                        return organizationRepository.save(newOrg);
                    });
            lead.setOrganization(org);
        }

        Organization finalOrg = org;
        Contact contact = contactRepository.findFirstByEmailIgnoreCaseAndDeletedAtIsNull(lead.getEmail())
                .orElseGet(() -> {
                    Contact newContact = new Contact();
                    newContact.setOrganization(finalOrg);
                    newContact.setFullName(lead.getName());
                    newContact.setEmail(lead.getEmail());
                    newContact.setPhone(lead.getPhone());
                    newContact.setJobTitle("Primary Stakeholder");
                    newContact.setNotes(lead.getQualificationNotes());
                    return contactRepository.save(newContact);
                });

        Opportunity opportunity = null;
        if (request != null && Boolean.TRUE.equals(request.createOpportunity())) {
            Opportunity opp = new Opportunity();
            opp.setOrganization(finalOrg);
            opp.setContact(contact);
            opp.setLead(lead);
            opp.setOwner(lead.getOwner() != null ? lead.getOwner() : helper.getCurrentActorOrNull());
            opp.setTitle(helper.firstNonBlank(
                    request.opportunityTitle(),
                    (finalOrg != null ? finalOrg.getName() : lead.getName()) + " — " + helper.firstNonBlank(lead.getServiceInterest(), "Engagement")
            ));
            opp.setStage(OpportunityStage.QUALIFIED);
            opp.setAmount(request.amount());
            opp.setCurrency(request.currency() != null ? request.currency().trim().toUpperCase() : "INR");
            opp.setServiceInterest(lead.getServiceInterest());
            opp.setNotes(lead.getQualificationNotes());
            opportunity = opportunityRepository.save(opp);

            OpportunityStageHistory history = new OpportunityStageHistory();
            history.setOpportunity(opportunity);
            history.setStage(OpportunityStage.QUALIFIED);
            history.setNote("Opportunity created during conversion of lead #" + lead.getId() + ".");
            history.setChangedBy(helper.getCurrentActorOrNull());
            history.setChangedAt(Instant.now());
            stageHistoryRepository.save(history);
        }

        StringBuilder summary = new StringBuilder("Contact #" + contact.getId());
        if (finalOrg != null) {
            summary.append(" · Organization #").append(finalOrg.getId());
        }
        if (opportunity != null) {
            summary.append(" · Opportunity #").append(opportunity.getId());
        }

        lead.setStatus(LeadStatus.CONVERTED);
        lead.setConvertedEntitySummary(summary.toString());
        Lead savedLead = leadRepository.save(lead);

        logInternalActivity(
                ActivityType.NOTE,
                "Converted lead #" + savedLead.getId() + " (" + savedLead.getName() + ")",
                "Converted to " + summary + ".",
                CrmEntityType.LEAD,
                savedLead.getId(),
                savedLead.getName(),
                savedLead.getOwner()
        );
        helper.audit("CRM_LEAD_CONVERTED", "LEAD", savedLead.getId(), ipAddress);

        return new LeadConvertResponse(
                crmMapper.toLeadDto(savedLead),
                crmMapper.toContactDto(contact, true),
                finalOrg != null ? crmMapper.toOrganizationDto(finalOrg, List.of(contact), opportunity != null ? List.of(opportunity) : List.of()) : null,
                opportunity != null ? crmMapper.toOpportunityDto(opportunity, List.of()) : null,
                "Lead converted successfully."
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<CrmActivityDto> listActivities(
            String search,
            String type,
            String entityType,
            Long entityId,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, "occurredAt", "desc", "occurredAt", Set.of("occurredAt", "createdAt"));
        Specification<CrmActivity> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (type != null && !type.isBlank() && !"ALL".equalsIgnoreCase(type)) {
                try {
                    predicates.add(cb.equal(root.get("activityType"), ActivityType.valueOf(type.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            if (entityType != null && !entityType.isBlank() && !"ALL".equalsIgnoreCase(entityType)) {
                try {
                    predicates.add(cb.equal(root.get("entityType"), CrmEntityType.valueOf(entityType.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            if (entityId != null) {
                predicates.add(cb.equal(root.get("entityId"), entityId));
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("subject")), pattern),
                        cb.like(cb.lower(root.get("summary")), pattern),
                        cb.like(cb.lower(root.get("entityLabel")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<CrmActivityDto> result = activityRepository.findAll(spec, pageable).map(crmMapper::toActivityDto);
        return PagedResponse.of(result, helper.crmCapabilities(true, false, false, null));
    }

    @Override
    @Transactional
    public CrmDetailResponse<CrmActivityDto> createActivity(CrmActivityCreateRequest request, String ipAddress) {
        String resolvedLabel = helper.resolveEntityLabel(request.entityType(), request.entityId(), request.entityLabel());
        if (request.entityType() != null && request.entityId() != null && resolvedLabel == null) {
            throw new ResourceNotFoundException("Referenced " + request.entityType().name().toLowerCase() + " record not found.");
        }

        CrmActivity activity = new CrmActivity();
        activity.setActivityType(request.type());
        activity.setSubject(request.subject().trim());
        activity.setSummary(request.summary().trim());
        activity.setEntityType(request.entityType());
        activity.setEntityId(request.entityId());
        activity.setEntityLabel(resolvedLabel);
        activity.setOwner(helper.resolveOwner(request.ownerId(), request.ownerName(), true));
        activity.setOccurredAt(request.occurredAt() != null ? request.occurredAt() : Instant.now());

        CrmActivity saved = activityRepository.save(activity);
        helper.audit("CRM_ACTIVITY_CREATED", "ACTIVITY", saved.getId(), ipAddress);

        return new CrmDetailResponse<>(
                crmMapper.toActivityDto(saved),
                helper.crmCapabilities(true, false, false, null)
        );
    }

    @Override
    @Transactional
    public void deleteEnquiry(Long id, String ipAddress) {
        Enquiry enquiry = enquiryRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enquiry not found."));
        enquiryRepository.delete(enquiry);
        enquiryRepository.flush();
        helper.audit("CRM_ENQUIRY_DELETED", "ENQUIRY", id, ipAddress);
    }

    @Override
    @Transactional
    public void deleteLead(Long id, String ipAddress) {
        Lead lead = leadRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead not found."));
        leadRepository.delete(lead);
        leadRepository.flush();
        helper.audit("CRM_LEAD_DELETED", "LEAD", id, ipAddress);
    }

    private void logInternalActivity(
            ActivityType type,
            String subject,
            String summary,
            CrmEntityType entityType,
            Long entityId,
            String entityLabel,
            User owner
    ) {
        CrmActivity activity = new CrmActivity();
        activity.setActivityType(type);
        activity.setSubject(subject);
        activity.setSummary(summary);
        activity.setEntityType(entityType);
        activity.setEntityId(entityId);
        activity.setEntityLabel(entityLabel);
        activity.setOwner(owner != null ? owner : helper.getCurrentActorOrNull());
        activity.setOccurredAt(Instant.now());
        activityRepository.save(activity);
    }
}
