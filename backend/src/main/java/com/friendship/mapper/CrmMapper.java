package com.friendship.mapper;

import com.friendship.dto.response.ContactDto;
import com.friendship.dto.response.ContactDto.OrganizationSummary;
import com.friendship.dto.response.CrmActivityDto;
import com.friendship.dto.response.EnquiryDto;
import com.friendship.dto.response.LeadDto;
import com.friendship.dto.response.OpportunityDto;
import com.friendship.dto.response.OpportunityDto.StageHistoryDto;
import com.friendship.dto.response.OrganizationDto;
import com.friendship.dto.response.OrganizationDto.RelatedContactDto;
import com.friendship.dto.response.OrganizationDto.RelatedOpportunityDto;
import com.friendship.entity.Contact;
import com.friendship.entity.CrmActivity;
import com.friendship.entity.Enquiry;
import com.friendship.entity.Lead;
import com.friendship.entity.Opportunity;
import com.friendship.entity.OpportunityStageHistory;
import com.friendship.entity.Organization;
import java.util.Collections;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class CrmMapper {

    public EnquiryDto toEnquiryDto(Enquiry entity) {
        return new EnquiryDto(
                entity.getId(),
                entity.getReferenceCode(),
                entity.getName(),
                entity.getEmail(),
                entity.getPhone(),
                entity.getCompany(),
                entity.getServiceInterest(),
                entity.getBudgetRange(),
                entity.getTimeline(),
                entity.getSource(),
                entity.getPriority().name(),
                entity.getStatus().name(),
                entity.getOwner() != null ? entity.getOwner().getId() : null,
                entity.getOwner() != null ? entity.getOwner().getFullName() : null,
                entity.getConvertedLead() != null ? entity.getConvertedLead().getId() : null,
                entity.getMessage(),
                entity.getNotes(),
                entity.isConsent(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    public LeadDto toLeadDto(Lead entity) {
        return new LeadDto(
                entity.getId(),
                entity.getOrganization() != null ? entity.getOrganization().getId() : null,
                entity.getOrganization() != null ? entity.getOrganization().getName() : null,
                entity.getOwner() != null ? entity.getOwner().getId() : null,
                entity.getOwner() != null ? entity.getOwner().getFullName() : null,
                entity.getName(),
                entity.getEmail(),
                entity.getPhone(),
                entity.getCompany(),
                entity.getServiceInterest(),
                entity.getSource(),
                entity.getStatus().name(),
                entity.getPriority().name(),
                entity.getQualificationScore(),
                entity.getTimeline(),
                entity.getQualificationNotes(),
                entity.getConvertedEntitySummary(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    public ContactDto toContactDto(Contact entity, boolean includeOrganizationSummary) {
        Organization org = entity.getOrganization();
        OrganizationSummary orgSummary = (includeOrganizationSummary && org != null)
                ? new OrganizationSummary(org.getId(), org.getName(), org.getIndustry())
                : null;
        return new ContactDto(
                entity.getId(),
                entity.getFullName(),
                entity.getEmail(),
                entity.getPhone(),
                entity.getJobTitle(),
                org != null ? org.getId() : null,
                org != null ? org.getName() : null,
                orgSummary,
                entity.getNotes(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    public OrganizationDto toOrganizationDto(
            Organization entity,
            List<Contact> relatedContacts,
            List<Opportunity> relatedOpportunities
    ) {
        List<RelatedContactDto> contactDtos = relatedContacts == null
                ? Collections.emptyList()
                : relatedContacts.stream()
                        .map(c -> new RelatedContactDto(
                                c.getId(),
                                c.getFullName(),
                                c.getEmail(),
                                c.getPhone(),
                                c.getJobTitle()
                        ))
                        .toList();
        List<RelatedOpportunityDto> oppDtos = relatedOpportunities == null
                ? Collections.emptyList()
                : relatedOpportunities.stream()
                        .map(o -> new RelatedOpportunityDto(
                                o.getId(),
                                o.getTitle(),
                                o.getStage().name(),
                                o.getAmount(),
                                o.getCurrency()
                        ))
                        .toList();

        return new OrganizationDto(
                entity.getId(),
                entity.getName(),
                entity.getIndustry(),
                entity.getStatus().name(),
                entity.getWebsite(),
                entity.getLocation(),
                entity.getSizeTier(),
                entity.getSizeTier(),
                entity.getAccountOwner() != null ? entity.getAccountOwner().getId() : null,
                entity.getAccountOwner() != null ? entity.getAccountOwner().getFullName() : null,
                entity.getBillingEmail(),
                entity.getTaxId(),
                entity.getNotes(),
                contactDtos,
                oppDtos,
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    public OpportunityDto toOpportunityDto(Opportunity entity, List<OpportunityStageHistory> history) {
        List<StageHistoryDto> historyDtos = history == null
                ? Collections.emptyList()
                : history.stream()
                        .map(h -> new StageHistoryDto(
                                h.getId(),
                                h.getStage().name(),
                                h.getNote(),
                                h.getChangedBy() != null ? h.getChangedBy().getFullName() : "System",
                                h.getChangedAt()
                        ))
                        .toList();

        return new OpportunityDto(
                entity.getId(),
                entity.getTitle(),
                entity.getOrganization() != null ? entity.getOrganization().getId() : null,
                entity.getOrganization() != null ? entity.getOrganization().getName() : null,
                entity.getContact() != null ? entity.getContact().getId() : null,
                entity.getContact() != null ? entity.getContact().getFullName() : null,
                entity.getContact() != null ? entity.getContact().getEmail() : null,
                entity.getLead() != null ? entity.getLead().getId() : null,
                entity.getOwner() != null ? entity.getOwner().getId() : null,
                entity.getOwner() != null ? entity.getOwner().getFullName() : null,
                entity.getStage().name(),
                entity.getAmount(),
                entity.getAmount(),
                entity.getCurrency(),
                entity.getExpectedCloseDate(),
                entity.getServiceInterest(),
                entity.getNotes(),
                historyDtos,
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }

    public CrmActivityDto toActivityDto(CrmActivity entity) {
        return new CrmActivityDto(
                entity.getId(),
                entity.getActivityType().name(),
                entity.getSubject(),
                entity.getSummary(),
                entity.getEntityType() != null ? entity.getEntityType().name() : null,
                entity.getEntityId(),
                entity.getEntityLabel(),
                entity.getOwner() != null ? entity.getOwner().getId() : null,
                entity.getOwner() != null ? entity.getOwner().getFullName() : null,
                entity.getOccurredAt(),
                entity.getCreatedAt()
        );
    }
}
