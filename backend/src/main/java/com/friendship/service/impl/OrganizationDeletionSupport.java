package com.friendship.service.impl;

import com.friendship.config.AppProperties;
import com.friendship.entity.Contract;
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.Project;
import com.friendship.entity.Quotation;
import com.friendship.entity.SupportTicket;
import com.friendship.exception.BusinessRuleException;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.SupportTicketRepository;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/**
 * Shared hard-deletion helper for Organization/Client records.
 * Protects organizations with recorded payments and removes dependent non-payment
 * child records before deleting the organization row from the database.
 */
@Component
@RequiredArgsConstructor
public class OrganizationDeletionSupport {

    private final OrganizationRepository organizationRepository;
    private final PaymentRepository paymentRepository;
    private final InvoiceRepository invoiceRepository;
    private final SupportTicketRepository supportTicketRepository;
    private final QuotationRepository quotationRepository;
    private final ProjectRepository projectRepository;
    private final ContractRepository contractRepository;
    private final AppProperties appProperties;

    public void deleteOrganizationPermanently(Organization org) {
        Long orgId = org.getId();
        List<Invoice> invoices = invoiceRepository.findByOrganizationIdOrderByIssueDateDescIdDesc(orgId);
        boolean hasPaidInvoices = invoices.stream()
                .anyMatch(inv -> inv.getPaidAmount() != null && inv.getPaidAmount().compareTo(BigDecimal.ZERO) > 0);
        if (paymentRepository.existsByOrganizationId(orgId) || hasPaidInvoices) {
            throw new BusinessRuleException(
                    "CANNOT_DELETE_CLIENT_WITH_PAYMENTS",
                    "Organizations with recorded payments cannot be deleted."
            );
        }

        if (!invoices.isEmpty()) {
            invoiceRepository.deleteAll(invoices);
            invoiceRepository.flush();
        }

        List<SupportTicket> tickets = supportTicketRepository.findByOrganizationIdInOrderByUpdatedAtDesc(List.of(orgId));
        if (!tickets.isEmpty()) {
            supportTicketRepository.deleteAll(tickets);
            supportTicketRepository.flush();
        }

        List<Quotation> quotations = quotationRepository.findByOrganizationId(orgId);
        if (!quotations.isEmpty()) {
            quotationRepository.deleteAll(quotations);
            quotationRepository.flush();
        }

        List<Project> projects = projectRepository.findByOrganizationId(orgId);
        if (!projects.isEmpty()) {
            projectRepository.deleteAll(projects);
            projectRepository.flush();
        }

        cleanupContractFiles(orgId);

        organizationRepository.delete(org);
        organizationRepository.flush();
    }

    private void cleanupContractFiles(Long orgId) {
        List<Contract> contracts = contractRepository.findByOrganizationIdOrderByCreatedAtDesc(orgId);
        Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
        for (Contract contract : contracts) {
            String key = contract.getStorageKey();
            if (key == null || key.isBlank()) {
                continue;
            }
            Path resolved = baseDir.resolve(key.trim()).normalize();
            if (resolved.startsWith(baseDir)) {
                try {
                    Files.deleteIfExists(resolved);
                } catch (IOException ignored) {
                    // Metadata deletion still proceeds if orphaned file cannot be removed
                }
            }
        }
    }
}
