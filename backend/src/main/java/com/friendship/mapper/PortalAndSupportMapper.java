package com.friendship.mapper;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.dto.response.ClientCommercialResponses.ClientApprovalDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientContractViewDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientDocumentMetaDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientInvoiceViewDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientLineItemDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientPaymentRecordDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientQuotationViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientDeliveryLeadDto;
import com.friendship.dto.response.ClientPortalResponses.ClientDocumentViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientMilestoneViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientOrgSummaryDto;
import com.friendship.dto.response.ClientPortalResponses.ClientProjectSummaryDto;
import com.friendship.dto.response.NotificationResponses.NotificationDto;
import com.friendship.dto.response.NotificationResponses.RelatedRecordDto;
import com.friendship.dto.response.SupportResponses.AdminSupportTicketDto;
import com.friendship.dto.response.SupportResponses.ClientSupportMessageDto;
import com.friendship.dto.response.SupportResponses.ClientSupportTicketDto;
import com.friendship.dto.response.SupportResponses.StaffAssigneeOptionDto;
import com.friendship.dto.response.SupportResponses.StaffMessageEntryDto;
import com.friendship.entity.Contract;
import com.friendship.entity.DeliverableApproval;
import com.friendship.entity.DocumentRecord;
import com.friendship.entity.Invoice;
import com.friendship.entity.InvoiceItem;
import com.friendship.entity.Milestone;
import com.friendship.entity.Notification;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Quotation;
import com.friendship.entity.QuotationItem;
import com.friendship.entity.SupportTicket;
import com.friendship.entity.TicketMessage;
import com.friendship.entity.User;
import com.friendship.enums.ApprovalStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.enums.SupportStatus;
import com.friendship.enums.VisibilityScope;
import com.friendship.service.impl.ProjectPaymentSummaryHelper.ProjectPaymentSummary;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class PortalAndSupportMapper {

    private static final TypeReference<List<String>> STRING_LIST_TYPE = new TypeReference<>() {};
    private final ObjectMapper objectMapper;

    public List<String> readDeliverables(String raw) {
        if (raw == null || raw.isBlank()) {
            return List.of();
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("[")) {
            try {
                List<String> parsed = objectMapper.readValue(trimmed, STRING_LIST_TYPE);
                return parsed != null ? parsed.stream().filter(s -> s != null && !s.isBlank()).toList() : List.of();
            } catch (Exception ignored) {
            }
        }
        return Arrays.stream(trimmed.split("\\r?\\n"))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();
    }

    public String writeDeliverables(List<String> items) {
        if (items == null || items.isEmpty()) {
            return null;
        }
        List<String> clean = items.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .toList();
        if (clean.isEmpty()) {
            return null;
        }
        try {
            return objectMapper.writeValueAsString(clean);
        } catch (Exception ex) {
            return String.join("\n", clean);
        }
    }

    public ClientOrgSummaryDto toClientOrgSummaryDto(Organization org) {
        return new ClientOrgSummaryDto(
                org.getId(),
                org.getName(),
                org.getIndustry(),
                org.getStatus().name(),
                org.getLocation()
        );
    }

    public ClientProjectSummaryDto toClientProjectSummaryDto(
            Project project,
            String currentMilestoneTitle,
            int milestonesCount,
            int completedMilestonesCount,
            int deliverablesCount,
            ProjectPaymentSummary paymentSummary
    ) {
        User owner = project.getOwner();
        ClientDeliveryLeadDto lead = owner != null
                ? new ClientDeliveryLeadDto(
                        owner.getId(),
                        owner.getFullName(),
                        owner.getJobTitle() != null && !owner.getJobTitle().isBlank()
                                ? owner.getJobTitle()
                                : "Delivery Lead"
                )
                : null;
        return new ClientProjectSummaryDto(
                project.getId(),
                project.getCode(),
                project.getName(),
                project.getOrganization().getId(),
                project.getOrganization().getName(),
                project.getStatus().name(),
                project.getStartDate(),
                project.getTargetEndDate(),
                project.getProgressPercent(),
                project.getSummary(),
                VisibilityScope.CLIENT_VISIBLE.name(),
                currentMilestoneTitle,
                lead,
                milestonesCount,
                completedMilestonesCount,
                deliverablesCount,
                project.getBudgetAmount(),
                project.getCurrency(),
                paymentSummary != null ? paymentSummary.advancePaidAmount() : null,
                paymentSummary != null ? paymentSummary.paidAmount() : null,
                paymentSummary != null ? paymentSummary.remainingAmount() : null,
                paymentSummary != null ? paymentSummary.pendingVerificationAmount() : null
        );
    }

    public ClientMilestoneViewDto toClientMilestoneViewDto(Milestone milestone) {
        return new ClientMilestoneViewDto(
                milestone.getId(),
                milestone.getProject().getId(),
                milestone.getTitle(),
                milestone.getStatus().name(),
                milestone.getDueDate(),
                milestone.getProgressPercent(),
                milestone.getVisibilityScope().name(),
                milestone.getDeliverableSummary()
        );
    }

    public ClientDocumentViewDto toClientDocumentViewDto(DocumentRecord doc) {
        boolean hasDownloadableFile = doc.getStorageKey() != null && !doc.getStorageKey().isBlank();
        return new ClientDocumentViewDto(
                doc.getId(),
                doc.getProject() != null ? doc.getProject().getId() : null,
                doc.getProject() != null ? doc.getProject().getName() : "General",
                doc.getOrganization() != null ? doc.getOrganization().getId() : null,
                doc.getMilestone() != null ? doc.getMilestone().getId() : null,
                doc.getTitle(),
                doc.getFileName(),
                doc.getCategory(),
                doc.getVersion(),
                doc.getMimeType(),
                doc.getFileSizeLabel(),
                doc.getDescription(),
                doc.getCreatedAt(),
                doc.getUploadedBy() != null ? doc.getUploadedBy().getFullName() : "Delivery Team",
                hasDownloadableFile ? "/api/client/documents/" + doc.getId() + "/download" : null,
                doc.getVisibilityScope().name(),
                Map.of("canPreview", true, "canDownload", hasDownloadableFile)
        );
    }

    public ClientQuotationViewDto toClientQuotationViewDto(Quotation quotation, List<QuotationItem> items) {
        List<ClientLineItemDto> lineItems = items.stream()
                .map(i -> new ClientLineItemDto(
                        i.getId(),
                        i.getItemName(),
                        i.getDescription(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getTaxCode(),
                        i.getDiscountCode(),
                        i.getLineSubtotal(),
                        i.getLineDiscount(),
                        i.getLineTax(),
                        i.getLineTotal()
                ))
                .toList();

        ClientDocumentMetaDto docMeta = new ClientDocumentMetaDto(
                quotation.getQuotationNumber() + "-v" + quotation.getVersion() + ".pdf",
                "application/pdf",
                "",
                null,
                quotation.getTitle()
        );

        return new ClientQuotationViewDto(
                quotation.getId(),
                quotation.getQuotationNumber(),
                quotation.getVersion(),
                quotation.getTitle(),
                quotation.getOpportunity() != null ? quotation.getOpportunity().getTitle() : "",
                quotation.getOrganization().getName(),
                quotation.getStatus().name(),
                quotation.getCurrency(),
                quotation.getSubtotal(),
                quotation.getDiscountTotal(),
                quotation.getTaxTotal(),
                quotation.getGrandTotal(),
                quotation.getPaymentStatus().name(),
                quotation.getIssueDate(),
                quotation.getValidUntil(),
                quotation.getTerms(),
                "Backend authoritative",
                lineItems,
                docMeta,
                Map.of("canPreview", true, "canDownload", false, "canPrint", true)
        );
    }

    public ClientContractViewDto toClientContractViewDto(Contract contract) {
        boolean hasFile = contract.getStorageKey() != null && !contract.getStorageKey().isBlank();
        ClientDocumentMetaDto docMeta = new ClientDocumentMetaDto(
                contract.getFileName() != null ? contract.getFileName() : contract.getContractNumber() + ".pdf",
                "application/pdf",
                "",
                hasFile ? "/api/client/contracts/" + contract.getId() + "/download" : null,
                contract.getTitle()
        );
        return new ClientContractViewDto(
                contract.getId(),
                contract.getContractNumber(),
                contract.getTitle(),
                contract.getContractType(),
                "",
                contract.getOrganization().getName(),
                contract.getStatus().name(),
                contract.getPaymentStatus().name(),
                contract.getCurrency(),
                contract.getContractValue(),
                contract.getBilledAmount(),
                contract.getRemainingAmount(),
                contract.getStartDate(),
                contract.getEndDate(),
                contract.getRenewalPolicy(),
                contract.getClientVisibleSummary(),
                "Backend authoritative",
                docMeta,
                Map.of("canPreview", true, "canDownload", hasFile, "canPrint", true)
        );
    }

    public ClientInvoiceViewDto toClientInvoiceViewDto(
            Invoice invoice,
            List<InvoiceItem> items,
            List<Payment> payments
    ) {
        List<ClientLineItemDto> lineItems = items.stream()
                .map(i -> new ClientLineItemDto(
                        i.getId(),
                        i.getItemName(),
                        i.getDescription(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getTaxCode(),
                        i.getDiscountCode(),
                        i.getLineSubtotal(),
                        i.getLineDiscount(),
                        i.getLineTax(),
                        i.getLineTotal()
                ))
                .toList();

        List<ClientPaymentRecordDto> paymentRecords = payments.stream()
                .map(ClientPaymentRecordDto::fromEntity)
                .toList();

        boolean canSubmitPayment = invoice.getPaymentStatus() != PaymentStatus.DRAFT
                && invoice.getPaymentStatus() != PaymentStatus.VOID
                && invoice.getPaymentStatus() != PaymentStatus.CANCELLED
                && invoice.getPaymentStatus() != PaymentStatus.PAID
                && invoice.getBalanceDue() != null
                && invoice.getBalanceDue().compareTo(BigDecimal.ZERO) > 0;

        ClientDocumentMetaDto docMeta = new ClientDocumentMetaDto(
                invoice.getInvoiceNumber() + ".pdf",
                "application/pdf",
                "",
                null,
                invoice.getTitle()
        );

        return new ClientInvoiceViewDto(
                invoice.getId(),
                invoice.getInvoiceNumber(),
                invoice.getTitle(),
                invoice.getProject() != null ? invoice.getProject().getName() : "",
                invoice.getContract() != null ? invoice.getContract().getContractNumber() : "",
                invoice.getIssueDate(),
                invoice.getDueDate(),
                invoice.getCurrency(),
                invoice.getSubtotal(),
                invoice.getDiscountTotal(),
                invoice.getTaxTotal(),
                invoice.getGrandTotal(),
                invoice.getPaidAmount(),
                invoice.getBalanceDue(),
                invoice.getPaymentStatus().name(),
                "Backend authoritative",
                lineItems,
                paymentRecords,
                docMeta,
                Map.of(
                        "canPreview", true,
                        "canDownload", false,
                        "canPrint", true,
                        "canSubmitPayment", canSubmitPayment
                )
        );
    }

    public ClientApprovalDto toClientApprovalDto(DeliverableApproval approval, boolean canAct) {
        boolean actionable = canAct && approval.getStatus() == ApprovalStatus.PENDING;
        return new ClientApprovalDto(
                approval.getId(),
                approval.getReferenceCode(),
                approval.getTitle(),
                approval.getCategory(),
                approval.getProject().getId(),
                approval.getProject().getName(),
                approval.getMilestone() != null ? approval.getMilestone().getId() : null,
                approval.getMilestone() != null ? approval.getMilestone().getTitle() : "",
                approval.getSummary(),
                readDeliverables(approval.getDeliverablesText()),
                approval.getStatus().name(),
                approval.getCreatedAt(),
                approval.getDueDate(),
                approval.getDecidedAt(),
                approval.getDecidedBy() != null ? approval.getDecidedBy().getFullName() : "",
                approval.getClientComment(),
                approval.getStatus() != ApprovalStatus.PENDING,
                Map.of("canApprove", actionable, "canRequestChanges", actionable)
        );
    }

    public ClientSupportTicketDto toClientSupportTicketDto(SupportTicket ticket, List<TicketMessage> visibleMessages) {
        List<ClientSupportMessageDto> messages = visibleMessages.stream()
                .filter(m -> m.getVisibility() == VisibilityScope.CLIENT_VISIBLE)
                .map(m -> new ClientSupportMessageDto(
                        m.getId(),
                        m.getAuthorName(),
                        m.getAuthorRole(),
                        m.getBody(),
                        m.getCreatedAt(),
                        m.getVisibility().name()
                ))
                .toList();

        boolean canReply = ticket.getStatus() != SupportStatus.CLOSED;
        return new ClientSupportTicketDto(
                ticket.getId(),
                ticket.getTicketNumber(),
                ticket.getSubject(),
                ticket.getCategory(),
                ticket.getProject() != null ? ticket.getProject().getId() : null,
                ticket.getProject() != null ? ticket.getProject().getName() : "",
                ticket.getStatus().name(),
                ticket.getPriority().name(),
                ticket.getDescription(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt(),
                messages,
                Map.of("canReply", canReply)
        );
    }

    public AdminSupportTicketDto toAdminSupportTicketDto(
            SupportTicket ticket,
            List<TicketMessage> allMessages,
            List<StaffAssigneeOptionDto> staffDirectory,
            boolean canWrite
    ) {
        List<StaffMessageEntryDto> clientMessages = allMessages.stream()
                .filter(m -> m.getVisibility() == VisibilityScope.CLIENT_VISIBLE)
                .map(m -> new StaffMessageEntryDto(
                        m.getId(),
                        m.getAuthorName(),
                        m.getAuthorRole(),
                        m.getMessageType().name(),
                        m.getVisibility().name(),
                        m.getBody(),
                        m.getBody(),
                        null,
                        m.getCreatedAt()
                ))
                .toList();

        List<StaffMessageEntryDto> internalNotes = allMessages.stream()
                .filter(m -> m.getVisibility() == VisibilityScope.INTERNAL_ONLY)
                .map(m -> new StaffMessageEntryDto(
                        m.getId(),
                        m.getAuthorName(),
                        m.getAuthorRole(),
                        m.getMessageType().name(),
                        m.getVisibility().name(),
                        m.getBody(),
                        m.getBody(),
                        m.getBody(),
                        m.getCreatedAt()
                ))
                .toList();

        User requester = ticket.getRequester();
        User assignee = ticket.getAssignee();
        String assigneeRole = assignee != null && !assignee.getRoles().isEmpty()
                ? assignee.getRoles().iterator().next().getName()
                : "";

        return new AdminSupportTicketDto(
                ticket.getId(),
                ticket.getTicketNumber(),
                ticket.getSubject(),
                ticket.getDescription(),
                ticket.getCategory(),
                ticket.getOrganization().getId(),
                ticket.getOrganization().getName(),
                requester != null ? requester.getFullName() : "",
                requester != null ? requester.getEmail() : "",
                ticket.getProject() != null ? ticket.getProject().getId() : null,
                ticket.getProject() != null ? ticket.getProject().getName() : "",
                ticket.getStatus().name(),
                ticket.getPriority().name(),
                assignee != null ? assignee.getId() : null,
                assignee != null ? assignee.getFullName() : "Unassigned",
                assigneeRole,
                ticket.getCreatedAt(),
                ticket.getUpdatedAt(),
                clientMessages,
                internalNotes,
                clientMessages.size(),
                internalNotes.size(),
                staffDirectory != null ? staffDirectory : Collections.emptyList(),
                Map.of(
                        "canReplyClient", canWrite && ticket.getStatus() != SupportStatus.CLOSED,
                        "canAddInternalNote", canWrite,
                        "canAssign", canWrite,
                        "canUpdateStatus", canWrite,
                        "canUpdatePriority", canWrite
                )
        );
    }

    public NotificationDto toNotificationDto(Notification n) {
        String entityIdStr = n.getEntityId() != null ? String.valueOf(n.getEntityId()) : "";
        boolean hasPath = n.getRelatedPath() != null && !n.getRelatedPath().isBlank();
        RelatedRecordDto relatedRecord = new RelatedRecordDto(
                n.getEntityType() != null ? n.getEntityType() : "",
                entityIdStr,
                hasPath ? n.getRelatedPath() : null,
                hasPath ? (n.getRelatedLabel() != null ? n.getRelatedLabel() : "View details") : null
        );
        return new NotificationDto(
                n.getId(),
                n.getTitle(),
                n.getMessage(),
                n.getCategory(),
                n.getSeverity().name(),
                n.getPortalScope().name(),
                n.isRead(),
                n.getCreatedAt(),
                n.getReadAt(),
                relatedRecord.path(),
                relatedRecord.label(),
                relatedRecord,
                Map.of(
                        "canMarkRead", !n.isRead(),
                        "canNavigate", hasPath
                )
        );
    }
}
