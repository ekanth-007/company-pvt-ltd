package com.friendship.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.config.AppProperties;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.QuotationActionRequest;
import com.friendship.dto.request.QuotationSendRequest;
import com.friendship.dto.request.QuotationUpsertRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.QuotationDto;
import com.friendship.dto.response.QuotationDto.QuotationVersionDto;
import com.friendship.entity.Opportunity;
import com.friendship.entity.Organization;
import com.friendship.entity.Quotation;
import com.friendship.entity.QuotationVersion;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.QuotationStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.SalesMapper;
import com.friendship.repository.OpportunityRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.QuotationVersionRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.NotificationService;
import com.friendship.service.SalesQuotationService;
import com.friendship.util.CodeGenerator;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class SalesQuotationServiceImpl implements SalesQuotationService {

    private static final Set<String> SORT_FIELDS = Set.of("updatedAt", "createdAt", "title", "grandTotal", "status");

    private final QuotationRepository quotationRepository;
    private final QuotationVersionRepository versionRepository;
    private final OrganizationRepository organizationRepository;
    private final OpportunityRepository opportunityRepository;
    private final QuotationPricingEngine pricingEngine;
    private final SalesMapper salesMapper;
    private final CrmLookupHelper helper;
    private final ObjectMapper objectMapper;
    private final AppProperties appProperties;
    private final NotificationService notificationService;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<QuotationDto> listQuotations(
            String search,
            String status,
            Long clientId,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir, "updatedAt", SORT_FIELDS);
        Specification<Quotation> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (clientId != null) {
                predicates.add(cb.equal(root.get("organization").get("id"), clientId));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), QuotationStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("quotationNumber")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("contactName")), pattern),
                        cb.like(cb.lower(root.get("organization").get("name")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<QuotationDto> result = quotationRepository.findAll(spec, pageable)
                .map(q -> salesMapper.toQuotationDto(q, List.of(), true));

        boolean writable = SecurityUtils.hasAuthority("quotations:write");
        return PagedResponse.of(result, Map.of(
                "canCreate", writable,
                "canEdit", writable,
                "canSubmitForApproval", writable,
                "canApprove", writable,
                "canSend", writable,
                "hasVersionHistory", true
        ));
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<QuotationDto> getQuotation(Long id) {
        Quotation quotation = findActiveQuotation(id);
        List<QuotationVersion> versions = versionRepository.findByQuotationIdOrderByVersionDescIdDesc(id);
        return new CrmDetailResponse<>(
                salesMapper.toQuotationDto(quotation, versions, true),
                buildCapabilities(quotation)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<QuotationVersionDto> getVersions(Long id) {
        findActiveQuotation(id);
        return versionRepository.findByQuotationIdOrderByVersionDescIdDesc(id).stream()
                .map(salesMapper::toVersionDto)
                .toList();
    }

    @Override
    @Transactional
    public CrmDetailResponse<QuotationDto> createQuotation(QuotationUpsertRequest request, String ipAddress) {
        Organization org = resolveClientOrganization(request);
        Opportunity opportunity = resolveOpportunity(request.opportunityId());
        User actor = helper.getCurrentActorOrNull();

        Quotation quotation = new Quotation();
        quotation.setQuotationNumber(CodeGenerator.nextPrefixedCode("QT", quotationRepository.count() + 1));
        quotation.setVersion(1);
        quotation.setStatus(QuotationStatus.DRAFT);
        quotation.setPaymentStatus(PaymentStatus.UNPAID);
        quotation.setOwner(actor);
        applyQuotationFields(quotation, request, org, opportunity);
        pricingEngine.applyPricing(quotation, request.items());

        Quotation saved = quotationRepository.save(quotation);
        QuotationVersion v1 = recordVersion(saved, "CREATED", "Quotation created.", actor);
        helper.audit("SALES_QUOTATION_CREATED", "QUOTATION", saved.getId(), ipAddress);

        return new CrmDetailResponse<>(
                salesMapper.toQuotationDto(saved, List.of(v1), true),
                buildCapabilities(saved)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<QuotationDto> updateQuotation(Long id, QuotationUpsertRequest request, String ipAddress) {
        Quotation quotation = findActiveQuotation(id);
        if (quotation.getStatus() != QuotationStatus.DRAFT && quotation.getStatus() != QuotationStatus.PENDING_APPROVAL) {
            throw new BusinessRuleException(
                    "QUOTATION_LOCKED",
                    "Only DRAFT or PENDING_APPROVAL quotations can be edited."
            );
        }

        Organization org = resolveClientOrganization(request);
        Opportunity opportunity = resolveOpportunity(request.opportunityId());
        User actor = helper.getCurrentActorOrNull();

        quotation.setVersion(quotation.getVersion() + 1);
        applyQuotationFields(quotation, request, org, opportunity);
        pricingEngine.applyPricing(quotation, request.items());

        Quotation saved = quotationRepository.save(quotation);
        recordVersion(saved, "UPDATED", "Quotation line items or commercial terms updated.", actor);
        helper.audit("SALES_QUOTATION_UPDATED", "QUOTATION", saved.getId(), ipAddress);

        List<QuotationVersion> versions = versionRepository.findByQuotationIdOrderByVersionDescIdDesc(saved.getId());
        return new CrmDetailResponse<>(
                salesMapper.toQuotationDto(saved, versions, true),
                buildCapabilities(saved)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<QuotationDto> submitForApproval(Long id, QuotationActionRequest request, String ipAddress) {
        Quotation quotation = findActiveQuotation(id);
        if (quotation.getStatus() != QuotationStatus.DRAFT) {
            throw new BusinessRuleException(
                    "INVALID_STATUS_TRANSITION",
                    "Only DRAFT quotations can be submitted for approval."
            );
        }

        User actor = helper.getCurrentActorOrNull();
        quotation.setStatus(QuotationStatus.PENDING_APPROVAL);
        quotation.setVersion(quotation.getVersion() + 1);

        Quotation saved = quotationRepository.save(quotation);
        String note = extractNote(request, "Submitted for internal approval.");
        recordVersion(saved, "SUBMITTED_FOR_APPROVAL", note, actor);
        helper.audit("SALES_QUOTATION_SUBMITTED", "QUOTATION", saved.getId(), ipAddress);

        List<QuotationVersion> versions = versionRepository.findByQuotationIdOrderByVersionDescIdDesc(saved.getId());
        return new CrmDetailResponse<>(
                salesMapper.toQuotationDto(saved, versions, true),
                buildCapabilities(saved)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<QuotationDto> approveQuotation(Long id, QuotationActionRequest request, String ipAddress) {
        Quotation quotation = findActiveQuotation(id);
        if (quotation.getStatus() != QuotationStatus.PENDING_APPROVAL) {
            throw new BusinessRuleException(
                    "INVALID_STATUS_TRANSITION",
                    "Only PENDING_APPROVAL quotations can be approved."
            );
        }

        User actor = helper.getCurrentActorOrNull();
        quotation.setStatus(QuotationStatus.APPROVED);
        quotation.setApprovedAt(Instant.now());
        quotation.setApprovedBy(actor);
        quotation.setVersion(quotation.getVersion() + 1);

        Quotation saved = quotationRepository.save(quotation);
        String note = extractNote(request, "Approved for release to client.");
        recordVersion(saved, "APPROVED", note, actor);
        helper.audit("SALES_QUOTATION_APPROVED", "QUOTATION", saved.getId(), ipAddress);

        List<QuotationVersion> versions = versionRepository.findByQuotationIdOrderByVersionDescIdDesc(saved.getId());
        return new CrmDetailResponse<>(
                salesMapper.toQuotationDto(saved, versions, true),
                buildCapabilities(saved)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<QuotationDto> rejectQuotation(Long id, QuotationActionRequest request, String ipAddress) {
        Quotation quotation = findActiveQuotation(id);
        if (quotation.getStatus() != QuotationStatus.PENDING_APPROVAL && quotation.getStatus() != QuotationStatus.SENT) {
            throw new BusinessRuleException(
                    "INVALID_STATUS_TRANSITION",
                    "Only PENDING_APPROVAL or SENT quotations can be rejected."
            );
        }

        User actor = helper.getCurrentActorOrNull();
        quotation.setStatus(QuotationStatus.REJECTED);
        quotation.setVersion(quotation.getVersion() + 1);

        Quotation saved = quotationRepository.save(quotation);
        String note = extractNote(request, "Quotation rejected.");
        recordVersion(saved, "REJECTED", note, actor);
        helper.audit("SALES_QUOTATION_REJECTED", "QUOTATION", saved.getId(), ipAddress);

        List<QuotationVersion> versions = versionRepository.findByQuotationIdOrderByVersionDescIdDesc(saved.getId());
        return new CrmDetailResponse<>(
                salesMapper.toQuotationDto(saved, versions, true),
                buildCapabilities(saved)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<QuotationDto> sendQuotation(Long id, QuotationSendRequest request, String ipAddress) {
        Quotation quotation = findActiveQuotation(id);
        if (quotation.getStatus() != QuotationStatus.APPROVED && quotation.getStatus() != QuotationStatus.SENT) {
            throw new BusinessRuleException(
                    "INVALID_STATUS_TRANSITION",
                    "Quotation must be APPROVED before it can be sent to the client."
            );
        }

        String targetEmail = helper.firstNonBlank(
                request != null ? request.recipientEmail() : null,
                quotation.getContactEmail()
        );
        if (targetEmail != null) {
            quotation.setContactEmail(targetEmail.toLowerCase());
        }

        User actor = helper.getCurrentActorOrNull();
        quotation.setStatus(QuotationStatus.SENT);
        quotation.setSentAt(Instant.now());
        quotation.setVersion(quotation.getVersion() + 1);

        Quotation saved = quotationRepository.save(quotation);
        sendQuotationEmailBestEffort(saved, targetEmail, request != null ? request.message() : null);

        if (saved.getOrganization() != null) {
            notificationService.notifyOrganizationClients(
                    saved.getOrganization().getId(),
                    "Quotation shared: " + saved.getQuotationNumber(),
                    saved.getTitle() + " (" + saved.getCurrency() + " " + saved.getGrandTotal()
                            + ") is ready for your review.",
                    "QUOTATION",
                    NotificationSeverity.INFO,
                    "QUOTATION",
                    saved.getId(),
                    "/client/billing?tab=quotations",
                    "Review quotation"
            );
        }

        String note = targetEmail != null ? "Sent quotation to " + targetEmail + "." : "Marked quotation as sent.";
        if (request != null && request.message() != null && !request.message().isBlank()) {
            note = note + " " + request.message().trim();
        }
        recordVersion(saved, "SENT", note, actor);
        helper.audit("SALES_QUOTATION_SENT", "QUOTATION", saved.getId(), ipAddress);

        List<QuotationVersion> versions = versionRepository.findByQuotationIdOrderByVersionDescIdDesc(saved.getId());
        return new CrmDetailResponse<>(
                salesMapper.toQuotationDto(saved, versions, true),
                buildCapabilities(saved)
        );
    }

    @Override
    @Transactional
    public void deleteQuotation(Long id, String ipAddress) {
        Quotation quotation = findActiveQuotation(id);
        quotationRepository.delete(quotation);
        quotationRepository.flush();
        helper.audit("SALES_QUOTATION_DELETED", "QUOTATION", id, ipAddress);
    }

    private Quotation findActiveQuotation(Long id) {
        return quotationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."));
    }

    private Organization resolveClientOrganization(QuotationUpsertRequest request) {
        Long orgId = request.clientId() != null ? request.clientId() : request.organizationId();
        if (orgId != null) {
            return organizationRepository.findByIdAndDeletedAtIsNull(orgId)
                    .orElseThrow(() -> new ResourceNotFoundException("Client organization not found."));
        }
        String name = helper.trimToNull(request.clientName());
        if (name == null) {
            throw new BusinessRuleException("CLIENT_REQUIRED", "Provide either clientId or clientName.");
        }
        return organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(name)
                .orElseGet(() -> {
                    Organization created = new Organization();
                    created.setName(name);
                    created.setIndustry("Technology Services");
                    created.setStatus(OrganizationStatus.ACTIVE);
                    created.setAccountOwner(helper.getCurrentActorOrNull());
                    return organizationRepository.save(created);
                });
    }

    private Opportunity resolveOpportunity(Long opportunityId) {
        if (opportunityId == null) {
            return null;
        }
        return opportunityRepository.findByIdAndDeletedAtIsNull(opportunityId)
                .orElseThrow(() -> new ResourceNotFoundException("Opportunity not found."));
    }

    private void applyQuotationFields(
            Quotation quotation,
            QuotationUpsertRequest request,
            Organization org,
            Opportunity opportunity
    ) {
        quotation.setTitle(request.title().trim());
        quotation.setOrganization(org);
        quotation.setOpportunity(opportunity);
        quotation.setContactName(helper.trimToNull(request.contactName()));
        quotation.setContactEmail(helper.trimToNull(request.contactEmail() != null ? request.contactEmail().toLowerCase() : null));
        quotation.setCurrency(request.currency() != null && !request.currency().isBlank()
                ? request.currency().trim().toUpperCase()
                : "INR");
        LocalDate issueDate = request.issueDate() != null ? request.issueDate() : LocalDate.now();
        if (request.validUntil() != null && request.validUntil().isBefore(issueDate)) {
            throw new BusinessRuleException(
                    "INVALID_QUOTATION_DATES",
                    "Valid until date cannot be earlier than issue date."
            );
        }
        quotation.setIssueDate(issueDate);
        quotation.setValidUntil(request.validUntil());
        quotation.setTerms(helper.trimToNull(request.terms()));
        quotation.setInternalNotes(helper.trimToNull(request.internalNotes()));
    }

    private QuotationVersion recordVersion(Quotation quotation, String action, String note, User actor) {
        QuotationVersion version = new QuotationVersion();
        version.setQuotation(quotation);
        version.setVersion(quotation.getVersion());
        version.setStatus(quotation.getStatus());
        version.setAction(action);
        version.setActor(actor);
        version.setActorName(actor != null ? actor.getFullName() : "System");
        version.setNote(note);
        version.setGrandTotal(quotation.getGrandTotal());
        version.setCurrency(quotation.getCurrency());
        version.setSnapshotJson(buildSnapshotJson(quotation));
        version.setCreatedAt(Instant.now());
        return versionRepository.save(version);
    }

    private String buildSnapshotJson(Quotation q) {
        try {
            return objectMapper.writeValueAsString(Map.of(
                    "quotationNumber", q.getQuotationNumber(),
                    "version", q.getVersion(),
                    "status", q.getStatus().name(),
                    "currency", q.getCurrency(),
                    "subtotal", q.getSubtotal(),
                    "discountTotal", q.getDiscountTotal(),
                    "taxTotal", q.getTaxTotal(),
                    "grandTotal", q.getGrandTotal(),
                    "itemCount", q.getItems().size()
            ));
        } catch (Exception ex) {
            return "{}";
        }
    }

    private String extractNote(QuotationActionRequest request, String fallback) {
        if (request == null) {
            return fallback;
        }
        String candidate = helper.firstNonBlank(request.comment(), request.note());
        return candidate != null ? candidate : fallback;
    }

    private Map<String, Object> buildCapabilities(Quotation q) {
        boolean writable = SecurityUtils.hasAuthority("quotations:write");
        QuotationStatus s = q.getStatus();
        return Map.of(
                "canCreate", writable,
                "canEdit", writable && (s == QuotationStatus.DRAFT || s == QuotationStatus.PENDING_APPROVAL),
                "canSubmitForApproval", writable && s == QuotationStatus.DRAFT,
                "canApprove", writable && s == QuotationStatus.PENDING_APPROVAL,
                "canReject", writable && (s == QuotationStatus.PENDING_APPROVAL || s == QuotationStatus.SENT),
                "canSend", writable && (s == QuotationStatus.APPROVED || s == QuotationStatus.SENT),
                "hasVersionHistory", true
        );
    }

    private void sendQuotationEmailBestEffort(Quotation quotation, String toEmail, String coverMessage) {
        if (toEmail == null || toEmail.isBlank()) {
            return;
        }
        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (sender == null) {
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(appProperties.getMail().getFrom());
            msg.setTo(toEmail);
            msg.setSubject("Friendship Quotation " + quotation.getQuotationNumber() + " — " + quotation.getTitle());
            msg.setText((coverMessage != null && !coverMessage.isBlank() ? coverMessage.trim() + "\n\n" : "")
                    + "Quotation Number: " + quotation.getQuotationNumber()
                    + "\nTotal: " + quotation.getCurrency() + " " + quotation.getGrandTotal());
            sender.send(msg);
        } catch (Exception ex) {
            log.warn("Quotation email skipped/failed for {}: {}", toEmail, ex.getMessage());
        }
    }
}
