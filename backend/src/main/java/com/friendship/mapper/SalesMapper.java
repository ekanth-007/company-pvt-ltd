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
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Quotation;
import com.friendship.entity.QuotationItem;
import com.friendship.entity.QuotationVersion;
import com.friendship.enums.ContractStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.ProjectStatus;
import com.friendship.enums.QuotationStatus;
import com.friendship.service.impl.ProjectPaymentSummaryHelper;
import com.friendship.service.impl.ProjectPaymentSummaryHelper.ProjectPaymentSummary;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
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
        return toClientDto(org, contacts, contracts, quotations, List.of(), Map.of(), List.of(), List.of());
    }

    public ClientDto toClientDto(
            Organization org,
            List<ClientContact> contacts,
            List<Contract> contracts,
            List<Quotation> quotations,
            List<Project> projects,
            Map<Long, ProjectPaymentSummary> projectSummaries,
            List<Invoice> invoices,
            List<Payment> payments
    ) {
        ClientRelationshipSummaryDto summary = buildRelationshipSummary(
                contacts,
                contracts,
                quotations,
                projects,
                projectSummaries,
                invoices,
                payments
        );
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
        return buildRelationshipSummary(contacts, contracts, quotations, 0);
    }

    public ClientRelationshipSummaryDto buildRelationshipSummary(
            List<ClientContact> contacts,
            List<Contract> contracts,
            List<Quotation> quotations,
            int activeProjectsCount
    ) {
        return buildRelationshipSummaryInternal(
                contacts,
                contracts,
                quotations,
                activeProjectsCount,
                List.of(),
                Map.of(),
                List.of(),
                List.of()
        );
    }

    public ClientRelationshipSummaryDto buildRelationshipSummary(
            List<ClientContact> contacts,
            List<Contract> contracts,
            List<Quotation> quotations,
            List<Project> projects,
            Map<Long, ProjectPaymentSummary> projectSummaries,
            List<Invoice> invoices,
            List<Payment> payments
    ) {
        int activeProjectsCount = (int) projects.stream()
                .filter(p -> p.getStatus() == ProjectStatus.PLANNING || p.getStatus() == ProjectStatus.ACTIVE)
                .count();
        return buildRelationshipSummaryInternal(
                contacts,
                contracts,
                quotations,
                activeProjectsCount,
                projects,
                projectSummaries != null ? projectSummaries : Map.of(),
                invoices != null ? invoices : List.of(),
                payments != null ? payments : List.of()
        );
    }

    private ClientRelationshipSummaryDto buildRelationshipSummaryInternal(
            List<ClientContact> contacts,
            List<Contract> contracts,
            List<Quotation> quotations,
            int activeProjectsCount,
            List<Project> projects,
            Map<Long, ProjectPaymentSummary> projectSummaries,
            List<Invoice> invoices,
            List<Payment> payments
    ) {
        int activeContracts = (int) contracts.stream()
                .filter(c -> c.getStatus() == ContractStatus.ACTIVE || c.getStatus() == ContractStatus.EXPIRING_SOON)
                .count();
        BigDecimal totalContractValue = sumAmounts(contracts.stream().map(Contract::getContractValue).toList());
        BigDecimal contractBilled = sumAmounts(contracts.stream().map(Contract::getBilledAmount).toList());
        BigDecimal contractRemaining = sumAmounts(contracts.stream().map(Contract::getRemainingAmount).toList());

        List<Invoice> activeInvoices = invoices.stream()
                .filter(SalesMapper::isBillableInvoice)
                .toList();

        Map<Long, List<Invoice>> invoicesByProject = activeInvoices.stream()
                .filter(inv -> inv.getProject() != null)
                .collect(Collectors.groupingBy(inv -> inv.getProject().getId()));

        List<Invoice> contractOnlyInvoices = activeInvoices.stream()
                .filter(inv -> inv.getProject() == null && inv.getContract() != null)
                .toList();
        BigDecimal contractInvTotal = sumAmounts(contractOnlyInvoices.stream().map(Invoice::getGrandTotal).toList());
        BigDecimal contractInvDue = sumAmounts(contractOnlyInvoices.stream().map(Invoice::getBalanceDue).toList());
        // Avoid double-counting invoices already covered by contract value/billed fields.
        BigDecimal effectiveContractBilled = contractBilled.max(contractInvTotal);
        BigDecimal effectiveContractOutstanding = contractRemaining.max(contractInvDue);
        BigDecimal effectiveContractCommitment = totalContractValue.max(effectiveContractBilled);

        BigDecimal projectBilledTotal = BigDecimal.ZERO;
        BigDecimal projectOutstandingTotal = BigDecimal.ZERO;
        BigDecimal projectCommitmentTotal = BigDecimal.ZERO;
        for (Project project : projects) {
            ProjectPaymentSummary ps = projectSummaries.get(project.getId());
            BigDecimal advancePaid = ps != null ? safeAmount(ps.advancePaidAmount()) : BigDecimal.ZERO;
            BigDecimal totalPaid = ps != null ? safeAmount(ps.paidAmount()) : BigDecimal.ZERO;
            boolean activeScope = project.getStatus() != ProjectStatus.CANCELLED;
            BigDecimal budgetRemaining = (activeScope && ps != null && ps.remainingAmount() != null)
                    ? safeAmount(ps.remainingAmount())
                    : BigDecimal.ZERO;

            List<Invoice> projInvoices = invoicesByProject.getOrDefault(project.getId(), List.of());
            BigDecimal projInvTotal = sumAmounts(projInvoices.stream().map(Invoice::getGrandTotal).toList());
            BigDecimal projInvDue = sumAmounts(projInvoices.stream().map(Invoice::getBalanceDue).toList());

            BigDecimal projOutstanding = budgetRemaining.max(projInvDue);
            BigDecimal projBilled = projInvTotal.add(advancePaid);
            BigDecimal projBudget = activeScope ? safeAmount(project.getBudgetAmount()) : BigDecimal.ZERO;
            BigDecimal projCommitment = projBudget.max(projBilled).max(totalPaid.add(projOutstanding));

            projectBilledTotal = projectBilledTotal.add(projBilled);
            projectOutstandingTotal = projectOutstandingTotal.add(projOutstanding);
            projectCommitmentTotal = projectCommitmentTotal.add(projCommitment);
        }

        List<Invoice> standaloneInvoices = activeInvoices.stream()
                .filter(inv -> inv.getProject() == null && inv.getContract() == null)
                .toList();
        BigDecimal standaloneBilled = sumAmounts(standaloneInvoices.stream().map(Invoice::getGrandTotal).toList());
        BigDecimal standaloneOutstanding = sumAmounts(standaloneInvoices.stream().map(Invoice::getBalanceDue).toList());

        // ProjectPaymentSummaryHelper already allocates org-level unlinked payments across projects when present.
        BigDecimal unlinkedPaymentsTotal = projects.isEmpty()
                ? sumAmounts(payments.stream()
                        .filter(p -> p.getInvoice() == null && p.getProject() == null)
                        .filter(p -> ProjectPaymentSummaryHelper.isSettledStatus(p.getStatus()))
                        .map(ProjectPaymentSummaryHelper::netPaymentAmount)
                        .toList())
                : BigDecimal.ZERO;

        BigDecimal billedTotal = effectiveContractBilled
                .add(projectBilledTotal)
                .add(standaloneBilled)
                .add(unlinkedPaymentsTotal)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal outstanding = effectiveContractOutstanding
                .add(projectOutstandingTotal)
                .add(standaloneOutstanding)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalCommitment = effectiveContractCommitment
                .add(projectCommitmentTotal)
                .add(standaloneBilled)
                .add(unlinkedPaymentsTotal)
                .setScale(2, RoundingMode.HALF_UP);

        String currency = resolveClientCurrency(contracts, activeInvoices, projects, quotations);
        String paymentStatus = resolveAggregatePaymentStatus(
                contracts,
                activeInvoices,
                totalCommitment,
                billedTotal,
                outstanding
        );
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
                totalContractValue,
                billedTotal,
                outstanding,
                paymentStatus,
                currency,
                contacts.size(),
                primary != null ? primary.getFullName() : null,
                primary != null ? primary.getEmail() : null,
                openQuotations,
                activeProjectsCount
        );
    }

    private static boolean isBillableInvoice(Invoice inv) {
        return inv.getPaymentStatus() != PaymentStatus.DRAFT
                && inv.getPaymentStatus() != PaymentStatus.VOID
                && inv.getPaymentStatus() != PaymentStatus.CANCELLED;
    }

    private static BigDecimal safeAmount(BigDecimal value) {
        return value != null && value.compareTo(BigDecimal.ZERO) > 0 ? value : BigDecimal.ZERO;
    }

    private static BigDecimal sumAmounts(List<BigDecimal> values) {
        return values.stream()
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private String resolveClientCurrency(
            List<Contract> contracts,
            List<Invoice> activeInvoices,
            List<Project> projects,
            List<Quotation> quotations
    ) {
        if (!contracts.isEmpty() && contracts.get(0).getCurrency() != null) {
            return contracts.get(0).getCurrency();
        }
        if (!activeInvoices.isEmpty() && activeInvoices.get(0).getCurrency() != null) {
            return activeInvoices.get(0).getCurrency();
        }
        if (!projects.isEmpty() && projects.get(0).getCurrency() != null) {
            return projects.get(0).getCurrency();
        }
        if (!quotations.isEmpty() && quotations.get(0).getCurrency() != null) {
            return quotations.get(0).getCurrency();
        }
        return "INR";
    }

    private String resolveAggregatePaymentStatus(
            List<Contract> contracts,
            List<Invoice> activeInvoices,
            BigDecimal totalCommitment,
            BigDecimal billedTotal,
            BigDecimal outstanding
    ) {
        if (totalCommitment.compareTo(BigDecimal.ZERO) == 0 && outstanding.compareTo(BigDecimal.ZERO) == 0) {
            return "NO_BALANCE";
        }
        boolean hasOverdueContract = contracts.stream().anyMatch(c -> c.getPaymentStatus() == PaymentStatus.OVERDUE);
        boolean hasOverdueInvoice = activeInvoices.stream()
                .anyMatch(inv -> inv.getPaymentStatus() == PaymentStatus.OVERDUE
                        && safeAmount(inv.getBalanceDue()).compareTo(BigDecimal.ZERO) > 0);
        if (hasOverdueContract || hasOverdueInvoice) {
            return PaymentStatus.OVERDUE.name();
        }
        if (outstanding.compareTo(BigDecimal.ZERO) == 0) {
            return PaymentStatus.PAID.name();
        }
        if (outstanding.compareTo(totalCommitment) < 0 || billedTotal.compareTo(BigDecimal.ZERO) > 0) {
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
