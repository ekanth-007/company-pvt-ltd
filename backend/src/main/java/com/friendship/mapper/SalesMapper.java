package com.friendship.mapper;

import com.friendship.dto.response.ClientContactDto;
import com.friendship.dto.response.ClientDto;
import com.friendship.dto.response.ClientDto.LinkedQuotationDto;
import com.friendship.dto.response.ClientRelationshipSummaryDto;
import com.friendship.dto.response.ContractDto;
import com.friendship.dto.response.ContractDto.ContractDocumentDto;
import com.friendship.dto.response.QuotationDto;
import com.friendship.dto.response.QuotationDto.QuotationLineItemDto;
import com.friendship.dto.response.QuotationDto.QuotationVersionDto;
import com.friendship.entity.ClientContact;
import com.friendship.entity.Contract;
import com.friendship.entity.Organization;
import com.friendship.entity.Quotation;
import com.friendship.entity.QuotationItem;
import com.friendship.entity.QuotationVersion;
import com.friendship.enums.ContractStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.QuotationStatus;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class SalesMapper {

    public QuotationDto toQuotationDto(Quotation q, List<QuotationVersion> versions, boolean includeInternal) {
        List<QuotationLineItemDto> itemDtos = q.getItems().stream()
                .map(this::toLineItemDto)
                .toList();
        List<QuotationVersionDto> versionDtos = versions == null
                ? List.of()
                : versions.stream().map(this::toVersionDto).toList();

        return new QuotationDto(
                q.getId(),
                q.getQuotationNumber(),
                q.getVersion(),
                q.getTitle(),
                q.getOrganization().getId(),
                q.getOrganization().getId(),
                q.getOrganization().getName(),
                q.getOrganization().getName(),
                q.getContactName(),
                q.getContactEmail(),
                q.getOpportunity() != null ? q.getOpportunity().getId() : null,
                q.getStatus().name(),
                q.getCurrency(),
                q.getSubtotal(),
                q.getDiscountTotal(),
                q.getTaxTotal(),
                q.getGrandTotal(),
                q.getBalance(),
                q.getPaymentStatus().name(),
                q.getIssueDate(),
                q.getValidUntil(),
                q.getTerms(),
                includeInternal ? q.getInternalNotes() : null,
                q.getOwner() != null ? q.getOwner().getId() : null,
                q.getOwner() != null ? q.getOwner().getFullName() : null,
                itemDtos,
                versionDtos,
                "Spring Boot server authoritative",
                q.getSentAt(),
                q.getApprovedAt(),
                q.getCreatedAt(),
                q.getUpdatedAt()
        );
    }

    public QuotationLineItemDto toLineItemDto(QuotationItem item) {
        return new QuotationLineItemDto(
                item.getId(),
                item.getSortOrder(),
                item.getItemName(),
                item.getDescription(),
                item.getQuantity(),
                item.getUnitPrice(),
                item.getUnitPrice(),
                item.getRateRef(),
                item.getTaxCode(),
                item.getDiscountCode(),
                item.getLineSubtotal(),
                item.getLineDiscount(),
                item.getLineTax(),
                item.getLineTotal()
        );
    }

    public QuotationVersionDto toVersionDto(QuotationVersion v) {
        return new QuotationVersionDto(
                v.getId(),
                v.getVersion(),
                v.getStatus().name(),
                v.getAction(),
                v.getActorName() != null ? v.getActorName() : "System",
                v.getCreatedAt(),
                v.getNote(),
                v.getGrandTotal(),
                v.getCurrency()
        );
    }

    public ClientContactDto toClientContactDto(ClientContact c) {
        return new ClientContactDto(
                c.getId(),
                c.getOrganization().getId(),
                c.getOrganization().getId(),
                c.getUser() != null ? c.getUser().getId() : null,
                c.getFullName(),
                c.getEmail(),
                c.getPhone(),
                c.getJobTitle(),
                c.getDepartment(),
                c.isPrimary(),
                c.getNotes(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    public ContractDto toContractDto(Contract c, boolean includeInternal) {
        boolean hasFile = c.getStorageKey() != null && !c.getStorageKey().isBlank();
        boolean canPreview = c.getFileName() != null || c.getClientVisibleSummary() != null;
        ContractDocumentDto doc = (c.getFileName() != null || c.getClientVisibleSummary() != null)
                ? new ContractDocumentDto(
                        c.getFileName(),
                        c.getMimeType(),
                        c.getFileSizeBytes(),
                        formatFileSize(c.getFileSizeBytes()),
                        hasFile ? "/api/contracts/" + c.getId() + "/download" : null,
                        c.getClientVisibleSummary(),
                        c.getUpdatedAt()
                )
                : null;

        return new ContractDto(
                c.getId(),
                c.getOrganization().getId(),
                c.getOrganization().getId(),
                c.getOrganization().getName(),
                c.getContractNumber(),
                c.getTitle(),
                c.getContractType(),
                c.getStatus().name(),
                c.getPaymentStatus().name(),
                c.getCurrency(),
                c.getContractValue(),
                c.getBilledAmount(),
                c.getBilledAmount(),
                c.getRemainingAmount(),
                c.getRemainingAmount(),
                c.getStartDate(),
                c.getEndDate(),
                c.getStartDate(),
                c.getEndDate(),
                c.getRenewalPolicy(),
                c.getClientVisibleSummary(),
                includeInternal ? c.getInternalNotes() : null,
                doc,
                Map.of(
                        "canPreview", canPreview,
                        "canDownload", hasFile
                ),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    public ClientDto toClientDto(
            Organization org,
            List<ClientContact> contacts,
            List<Contract> contracts,
            List<Quotation> quotations
    ) {
        ClientRelationshipSummaryDto summary = buildRelationshipSummary(contacts, contracts, quotations);
        List<ClientContactDto> contactDtos = contacts.stream().map(this::toClientContactDto).toList();
        List<ContractDto> contractDtos = contracts.stream().map(c -> toContractDto(c, true)).toList();
        List<LinkedQuotationDto> quotationDtos = quotations.stream()
                .map(q -> new LinkedQuotationDto(
                        q.getId(),
                        q.getQuotationNumber(),
                        q.getTitle(),
                        q.getStatus().name(),
                        q.getGrandTotal(),
                        q.getCurrency(),
                        q.getValidUntil()
                ))
                .toList();

        return new ClientDto(
                org.getId(),
                String.format("CL-%04d", org.getId()),
                org.getName(),
                org.getIndustry(),
                org.getStatus().name(),
                org.getWebsite(),
                org.getLocation(),
                org.getAccountOwner() != null ? org.getAccountOwner().getId() : null,
                org.getAccountOwner() != null ? org.getAccountOwner().getFullName() : null,
                org.getBillingEmail(),
                org.getTaxId(),
                org.getNotes(),
                summary.currency(),
                summary.activeContractsCount(),
                summary.totalContractValue(),
                summary.billedTotal(),
                summary.outstandingBalance(),
                summary.paymentStatus(),
                quotationDtos,
                contactDtos,
                contractDtos,
                summary,
                org.getCreatedAt(),
                org.getUpdatedAt()
        );
    }

    public ClientRelationshipSummaryDto buildRelationshipSummary(
            List<ClientContact> contacts,
            List<Contract> contracts,
            List<Quotation> quotations
    ) {
        int activeContracts = (int) contracts.stream()
                .filter(c -> c.getStatus() == ContractStatus.ACTIVE || c.getStatus() == ContractStatus.EXPIRING_SOON)
                .count();
        BigDecimal totalValue = contracts.stream()
                .map(Contract::getContractValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal billedTotal = contracts.stream()
                .map(Contract::getBilledAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal outstanding = contracts.stream()
                .map(Contract::getRemainingAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        String currency = contracts.isEmpty()
                ? (quotations.isEmpty() ? "INR" : quotations.get(0).getCurrency())
                : contracts.get(0).getCurrency();

        String paymentStatus = resolveAggregatePaymentStatus(contracts, totalValue, outstanding);
        ClientContact primary = contacts.stream().filter(ClientContact::isPrimary).findFirst()
                .orElse(contacts.isEmpty() ? null : contacts.get(0));

        int openQuotations = (int) quotations.stream()
                .filter(q -> q.getStatus() == QuotationStatus.DRAFT
                        || q.getStatus() == QuotationStatus.PENDING_APPROVAL
                        || q.getStatus() == QuotationStatus.APPROVED
                        || q.getStatus() == QuotationStatus.SENT)
                .count();

        return new ClientRelationshipSummaryDto(
                activeContracts,
                contracts.size(),
                totalValue,
                billedTotal,
                outstanding,
                paymentStatus,
                currency,
                contacts.size(),
                primary != null ? primary.getFullName() : null,
                primary != null ? primary.getEmail() : null,
                openQuotations,
                0
        );
    }

    private String resolveAggregatePaymentStatus(List<Contract> contracts, BigDecimal totalValue, BigDecimal outstanding) {
        if (contracts.isEmpty() || totalValue.compareTo(BigDecimal.ZERO) == 0) {
            return "NO_BALANCE";
        }
        if (contracts.stream().anyMatch(c -> c.getPaymentStatus() == PaymentStatus.OVERDUE)) {
            return PaymentStatus.OVERDUE.name();
        }
        if (outstanding.compareTo(BigDecimal.ZERO) == 0) {
            return PaymentStatus.PAID.name();
        }
        if (outstanding.compareTo(totalValue) < 0) {
            return PaymentStatus.PARTIALLY_PAID.name();
        }
        return PaymentStatus.UNPAID.name();
    }

    private String formatFileSize(Long bytes) {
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
