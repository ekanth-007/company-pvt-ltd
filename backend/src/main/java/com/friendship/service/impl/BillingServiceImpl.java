package com.friendship.service.impl;

import com.friendship.config.AttendanceClockConfig.SwitchableClock;
import com.friendship.dto.request.BillingRequests.InvoiceCreateRequest;
import com.friendship.dto.request.BillingRequests.InvoiceStatusPatchRequest;
import com.friendship.dto.request.BillingRequests.PaymentRecordRequest;
import com.friendship.dto.request.BillingRequests.PaymentVerificationRequest;
import com.friendship.dto.request.QuotationLineItemRequest;
import com.friendship.dto.response.BillingResponses.BillingSummaryDto;
import com.friendship.dto.response.BillingResponses.InvoiceDto;
import com.friendship.dto.response.BillingResponses.InvoiceListResponse;
import com.friendship.dto.response.BillingResponses.PaymentDto;
import com.friendship.dto.response.BillingResponses.PaymentListResponse;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.entity.Contract;
import com.friendship.entity.Invoice;
import com.friendship.entity.InvoiceItem;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Quotation;
import com.friendship.entity.User;
import com.friendship.enums.NotificationSeverity;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.BillingAndSettingsMapper;
import com.friendship.modules.finance.service.FinanceIntegrationService;
import com.friendship.modules.payments.service.PaymentGatewayContext;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.InvoiceItemRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.service.BillingService;
import com.friendship.service.NotificationService;
import com.friendship.util.CodeGenerator;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class BillingServiceImpl implements BillingService {

    private final InvoiceRepository invoiceRepository;
    private final InvoiceItemRepository invoiceItemRepository;
    private final PaymentRepository paymentRepository;
    private final OrganizationRepository organizationRepository;
    private final ProjectRepository projectRepository;
    private final ContractRepository contractRepository;
    private final QuotationRepository quotationRepository;
    private final QuotationPricingEngine pricingEngine;
    private final NotificationService notificationService;
    private final BillingAndSettingsMapper mapper;
    private final CrmLookupHelper helper;
    private final FinanceIntegrationService financeIntegrationService;
    private final SwitchableClock attendanceClock;

    @Override
    @Transactional(readOnly = true)
    public InvoiceListResponse listInvoices(String search, String paymentStatus, Integer page, Integer pageSize) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "issueDate", "desc", "issueDate");
        Specification<Invoice> spec = buildInvoiceSpecification(search, paymentStatus);
        Page<Invoice> springPage = invoiceRepository.findAll(spec, pageable);

        List<InvoiceDto> items = springPage.getContent().stream()
                .map(inv -> mapper.toInvoiceDto(
                        inv,
                        invoiceItemRepository.findByInvoiceIdOrderBySortOrderAscIdAsc(inv.getId()),
                        paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(inv.getId())
                ))
                .toList();

        return new InvoiceListResponse(
                items,
                computeOverallSummary(),
                springPage.getNumber() + 1,
                springPage.getSize(),
                springPage.getTotalElements(),
                Math.max(1, springPage.getTotalPages())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<InvoiceDto> getInvoice(Long id) {
        Invoice invoice = findInvoiceOrThrow(id);
        InvoiceDto dto = mapper.toInvoiceDto(
                invoice,
                invoiceItemRepository.findByInvoiceIdOrderBySortOrderAscIdAsc(invoice.getId()),
                paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(invoice.getId())
        );
        return new CrmDetailResponse<>(dto, Map.of("canPreview", true, "canPrint", true));
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getInvoicePrintMetadata(Long id) {
        Invoice invoice = findInvoiceOrThrow(id);
        return Map.of("fileName", invoice.getInvoiceNumber() + ".pdf");
    }

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> getPaymentDocumentMetadata(Long id, String action) {
        if (!"print".equalsIgnoreCase(action) && !"download".equalsIgnoreCase(action)) {
            throw new ResourceNotFoundException("Payment action not found.");
        }
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found."));
        String receiptNumber = helper.trimToNull(payment.getReceiptNumber());
        if (receiptNumber == null) {
            throw new BusinessRuleException("RECEIPT_UNAVAILABLE", "Payment receipt is not yet available.");
        }
        return Map.of("fileName", receiptNumber + ".pdf");
    }

    @Override
    @Transactional
    public CrmDetailResponse<InvoiceDto> createInvoice(InvoiceCreateRequest request, String ipAddress) {
        Organization organization = resolveOrganization(request);
        Project project = request.projectId() != null
                ? projectRepository.findByIdAndDeletedAtIsNull(request.projectId())
                        .orElseThrow(() -> new ResourceNotFoundException("Project not found."))
                : null;
        Contract contract = request.contractId() != null
                ? contractRepository.findById(request.contractId())
                        .orElseThrow(() -> new ResourceNotFoundException("Contract not found."))
                : null;
        Quotation quotation = request.quotationId() != null
                ? quotationRepository.findByIdAndDeletedAtIsNull(request.quotationId())
                        .orElseThrow(() -> new ResourceNotFoundException("Quotation not found."))
                : null;

        List<QuotationLineItemRequest> lineInputs = request.items();
        if ((lineInputs == null || lineInputs.isEmpty()) && quotation != null) {
            lineInputs = quotation.getItems().stream()
                    .map(qi -> new QuotationLineItemRequest(
                            qi.getItemName(),
                            qi.getDescription(),
                            qi.getQuantity(),
                            qi.getUnitPrice(),
                            qi.getUnitPrice(),
                            qi.getRateRef(),
                            qi.getTaxCode(),
                            qi.getDiscountCode()
                    ))
                    .toList();
        }
        if (lineInputs == null || lineInputs.isEmpty()) {
            throw new BusinessRuleException("EMPTY_INVOICE_ITEMS", "At least one invoice line item is required.");
        }

        LocalDate issueDate = request.issueDate() != null ? request.issueDate() : LocalDate.now(attendanceClock);
        LocalDate dueDate = request.dueDate() != null ? request.dueDate() : issueDate.plusDays(15);
        if (dueDate.isBefore(issueDate)) {
            throw new BusinessRuleException("INVALID_INVOICE_DATES", "Due date cannot be earlier than issue date.");
        }

        PaymentStatus initialStatus = request.paymentStatus() != null
                ? request.paymentStatus()
                : PaymentStatus.UNPAID;
        if (initialStatus == PaymentStatus.PAID || initialStatus == PaymentStatus.PARTIALLY_PAID
                || initialStatus == PaymentStatus.VOID || initialStatus == PaymentStatus.CANCELLED) {
            throw new BusinessRuleException(
                    "INVALID_INITIAL_INVOICE_STATUS",
                    "New invoices must start as DRAFT, ISSUED, or UNPAID."
            );
        }

        Invoice invoice = new Invoice();
        invoice.setInvoiceNumber(generateUniqueInvoiceNumber());
        invoice.setTitle(request.title().trim());
        invoice.setOrganization(organization);
        invoice.setProject(project);
        invoice.setContract(contract);
        invoice.setQuotation(quotation);
        invoice.setIssueDate(issueDate);
        invoice.setDueDate(dueDate);
        invoice.setCurrency(helper.firstNonBlank(request.currency(), "INR").toUpperCase());
        invoice.setBillingAddress(helper.trimToNull(request.billingAddress()));
        invoice.setNotes(helper.trimToNull(request.notes()));
        invoice.setPaymentStatus(initialStatus);

        List<InvoiceItem> builtItems = pricingEngine.buildInvoiceItems(invoice, lineInputs);
        invoice.setPaidAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        invoice.setBalanceDue(invoice.getGrandTotal());

        Invoice saved = invoiceRepository.save(invoice);
        invoiceItemRepository.saveAll(builtItems);
        financeIntegrationService.onInvoiceIssued(saved);

        helper.audit("INVOICE_CREATED", "INVOICE", saved.getId(), ipAddress);

        if (saved.getPaymentStatus() != PaymentStatus.DRAFT) {
            notificationService.notifyOrganizationClients(
                    organization.getId(),
                    "New invoice issued: " + saved.getInvoiceNumber(),
                    saved.getTitle() + " — Total " + saved.getCurrency() + " " + saved.getGrandTotal()
                            + ", due " + saved.getDueDate(),
                    "BILLING",
                    NotificationSeverity.INFO,
                    "INVOICE",
                    saved.getId(),
                    "/client/billing",
                    "View invoice"
            );
        }

        return new CrmDetailResponse<>(
                mapper.toInvoiceDto(saved, builtItems, List.of()),
                Map.of("canPreview", true, "canPrint", true)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<InvoiceDto> updateInvoiceStatus(
            Long id,
            InvoiceStatusPatchRequest request,
            String ipAddress
    ) {
        Invoice invoice = findInvoiceOrThrow(id);
        PaymentStatus target = request.status();
        if (target == PaymentStatus.PAID || target == PaymentStatus.PARTIALLY_PAID) {
            throw new BusinessRuleException(
                    "PAYMENT_REQUIRED_FOR_SETTLEMENT",
                    "Use payment recording to transition an invoice to PARTIALLY_PAID or PAID."
            );
        }
        if ((target == PaymentStatus.VOID || target == PaymentStatus.CANCELLED)
                && invoice.getPaidAmount().compareTo(BigDecimal.ZERO) > 0) {
            throw new BusinessRuleException(
                    "CANNOT_VOID_PAID_INVOICE",
                    "Cannot void or cancel an invoice that already has recorded payments."
            );
        }

        PaymentStatus previous = invoice.getPaymentStatus();
        invoice.setPaymentStatus(target);
        Invoice saved = invoiceRepository.save(invoice);
        if (target == PaymentStatus.VOID || target == PaymentStatus.CANCELLED) {
            financeIntegrationService.onInvoiceVoidedOrDeleted(saved, "Invoice " + target.name().toLowerCase());
        } else {
            financeIntegrationService.onInvoiceIssued(saved);
        }
        helper.audit("INVOICE_STATUS_UPDATED", "INVOICE", saved.getId(), ipAddress);

        if (previous == PaymentStatus.DRAFT && (target == PaymentStatus.ISSUED || target == PaymentStatus.UNPAID)) {
            notificationService.notifyOrganizationClients(
                    saved.getOrganization().getId(),
                    "Invoice issued: " + saved.getInvoiceNumber(),
                    saved.getTitle() + " is now open for payment (" + saved.getCurrency() + " " + saved.getGrandTotal() + ").",
                    "BILLING",
                    NotificationSeverity.INFO,
                    "INVOICE",
                    saved.getId(),
                    "/client/billing",
                    "View invoice"
            );
        }

        return getInvoice(saved.getId());
    }

    @Override
    @Transactional
    public CrmDetailResponse<PaymentDto> recordPayment(
            Long invoiceIdFromPath,
            PaymentRecordRequest request,
            String ipAddress
    ) {
        Long resolvedInvoiceId = invoiceIdFromPath != null ? invoiceIdFromPath : request.invoiceId();
        if (resolvedInvoiceId == null) {
            throw new BusinessRuleException("INVOICE_ID_REQUIRED", "Invoice ID is required to record a payment.");
        }

        Invoice invoice = invoiceRepository.findLockedById(resolvedInvoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
        if (invoice.getPaymentStatus() == PaymentStatus.DRAFT
                || invoice.getPaymentStatus() == PaymentStatus.VOID
                || invoice.getPaymentStatus() == PaymentStatus.CANCELLED) {
            throw new BusinessRuleException(
                    "INVALID_INVOICE_STATE",
                    "Cannot record payments against DRAFT, VOID, or CANCELLED invoices."
            );
        }
        if (invoice.getBalanceDue().compareTo(BigDecimal.ZERO) <= 0
                || invoice.getPaymentStatus() == PaymentStatus.PAID) {
            throw new BusinessRuleException("INVOICE_ALREADY_PAID", "Invoice is already settled in full.");
        }

        BigDecimal paymentAmount = request.amount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal pendingGatewayAmount = paymentRepository.sumPendingAmountByInvoiceId(invoice.getId());
        BigDecimal availableBalance = invoice.getBalanceDue()
                .subtract(pendingGatewayAmount != null ? pendingGatewayAmount : BigDecimal.ZERO)
                .max(BigDecimal.ZERO);
        if (paymentAmount.compareTo(availableBalance) > 0) {
            throw new BusinessRuleException(
                    "OVERPAYMENT_REJECTED",
                    pendingGatewayAmount != null && pendingGatewayAmount.compareTo(BigDecimal.ZERO) > 0
                            ? "Payment amount (" + paymentAmount + ") exceeds available balance due (" + availableBalance + ") while a gateway payment (" + pendingGatewayAmount + ") is pending."
                            : "Payment amount (" + paymentAmount + ") exceeds remaining balance due (" + invoice.getBalanceDue() + ")."
            );
        }

        String normalizedRef = request.referenceNumber().trim();
        String clientRefKey = invoice.getOrganization().getId() + ":" + normalizedRef.toUpperCase(Locale.ROOT);
        paymentRepository.findByClientReferenceKey(clientRefKey).ifPresent(existing -> {
            if (!"FAILED".equalsIgnoreCase(existing.getStatus())
                    && !"REJECTED".equalsIgnoreCase(existing.getStatus())
                    && !"CANCELLED".equalsIgnoreCase(existing.getStatus())) {
                throw new BusinessRuleException(
                        "DUPLICATE_PAYMENT_REFERENCE",
                        "Payment reference " + normalizedRef + " is already recorded or awaiting verification."
                );
            }
        });

        User actor = helper.getCurrentActorOrNull();
        Instant now = attendanceClock.instant();
        Instant paidAt = request.paidAt() != null ? request.paidAt() : now;

        Payment payment = new Payment();
        payment.setReceiptNumber(generateUniqueReceiptNumber());
        payment.setReferenceNumber(normalizedRef);
        payment.setClientReferenceKey(clientRefKey);
        payment.setIdempotencyKey(PaymentGatewayContext.getIdempotencyKey());
        payment.setInvoice(invoice);
        payment.setOrganization(invoice.getOrganization());
        payment.setPaidAt(paidAt);
        payment.setAmount(paymentAmount);
        payment.setCurrency(invoice.getCurrency());
        payment.setMethodLabel(request.paymentMethodLabel().trim());
        payment.setStatus("SETTLED");
        payment.setReceiptIssuedAt(now);
        payment.setReceiptIssuedBy(actor != null ? actor.getFullName() : "Friendship Finance Desk");
        payment.setNotes(helper.trimToNull(request.notes()));
        Payment savedPayment = paymentRepository.save(payment);
        BigDecimal balanceDue = recalculateInvoiceSettlement(invoice);
        financeIntegrationService.onClientPaymentSettled(savedPayment);

        helper.audit("PAYMENT_RECORDED", "PAYMENT", savedPayment.getId(), ipAddress);

        notificationService.notifyOrganizationClients(
                invoice.getOrganization().getId(),
                "Payment receipt " + savedPayment.getReceiptNumber(),
                "Received " + savedPayment.getCurrency() + " " + savedPayment.getAmount()
                        + " against " + invoice.getInvoiceNumber() + " (Balance due: " + balanceDue + ").",
                "BILLING",
                NotificationSeverity.SUCCESS,
                "INVOICE",
                invoice.getId(),
                "/client/billing",
                "View receipt"
        );

        PaymentDto dto = mapper.toPaymentDto(savedPayment);
        return new CrmDetailResponse<>(dto, Map.of("canDownloadReceipt", true, "canPrintReceipt", true));
    }

    @Override
    @Transactional
    public CrmDetailResponse<PaymentDto> verifyPayment(
            Long paymentId,
            PaymentVerificationRequest request,
            String ipAddress
    ) {
        Payment payment = paymentRepository.findLockedById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found."));
        if (!"PENDING_VERIFICATION".equalsIgnoreCase(payment.getStatus())) {
            throw new BusinessRuleException(
                    "PAYMENT_NOT_PENDING",
                    "Only payments awaiting verification can be approved or rejected."
            );
        }

        String action = request.action().trim().toUpperCase();
        Invoice invoice = payment.getInvoice() != null
                ? invoiceRepository.findLockedById(payment.getInvoice().getId())
                        .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."))
                : null;
        User actor = helper.getCurrentActorOrNull();
        String actorName = actor != null ? actor.getFullName() : "Friendship Finance Desk";
        String adminNote = helper.trimToNull(request.notes());

        if ("APPROVE".equals(action) || "SETTLED".equals(action)) {
            if (invoice != null && (invoice.getPaymentStatus() == PaymentStatus.DRAFT
                    || invoice.getPaymentStatus() == PaymentStatus.VOID
                    || invoice.getPaymentStatus() == PaymentStatus.CANCELLED)) {
                throw new BusinessRuleException(
                        "INVALID_INVOICE_STATE",
                        "Cannot settle payment against DRAFT, VOID, or CANCELLED invoice."
                );
            }
            if (invoice != null && payment.getAmount().compareTo(invoice.getBalanceDue()) > 0) {
                throw new BusinessRuleException(
                        "OVERPAYMENT_REJECTED",
                        "Submitted amount (" + payment.getAmount() + ") exceeds remaining balance due ("
                                + invoice.getBalanceDue() + ")."
                );
            }
            payment.setStatus("SETTLED");
            payment.setReceiptNumber(generateUniqueReceiptNumber());
            payment.setReceiptIssuedAt(Instant.now());
            payment.setReceiptIssuedBy(actorName);
            if (adminNote != null) {
                payment.setNotes(adminNote);
            }
            Payment saved = paymentRepository.save(payment);
            BigDecimal balanceDue = invoice != null ? recalculateInvoiceSettlement(invoice) : BigDecimal.ZERO;
            financeIntegrationService.onClientPaymentSettled(saved);

            helper.audit("PAYMENT_VERIFIED", "PAYMENT", saved.getId(), ipAddress);
            String targetLabel = invoice != null ? invoice.getInvoiceNumber() : "Direct / Advance Payment";
            String summaryText = invoice != null
                    ? "Payment of " + saved.getCurrency() + " " + saved.getAmount()
                            + " against " + targetLabel + " was verified (Balance due: " + balanceDue + ")."
                    : "Direct payment of " + saved.getCurrency() + " " + saved.getAmount()
                            + " was verified by finance.";
            notificationService.notifyOrganizationClients(
                    payment.getOrganization().getId(),
                    "Payment verified — receipt " + saved.getReceiptNumber(),
                    summaryText,
                    "BILLING",
                    NotificationSeverity.SUCCESS,
                    invoice != null ? "INVOICE" : "PAYMENT",
                    invoice != null ? invoice.getId() : saved.getId(),
                    "/client/billing?tab=invoices",
                    "View receipt"
            );
            return new CrmDetailResponse<>(
                    mapper.toPaymentDto(saved),
                    Map.of("canDownloadReceipt", true, "canPrintReceipt", true)
            );
        }

        if ("REJECT".equals(action) || "REJECTED".equals(action)) {
            payment.setStatus("REJECTED");
            payment.setClientReferenceKey(null);
            payment.setReceiptIssuedBy(actorName);
            if (adminNote != null) {
                payment.setNotes(adminNote);
            }
            Payment saved = paymentRepository.save(payment);
            helper.audit("PAYMENT_REJECTED", "PAYMENT", saved.getId(), ipAddress);
            String targetLabel = invoice != null ? invoice.getInvoiceNumber() : "Direct / Advance Payment";
            notificationService.notifyOrganizationClients(
                    payment.getOrganization().getId(),
                    "Payment reference needs attention — " + targetLabel,
                    "Submitted payment reference " + saved.getReferenceNumber()
                            + " could not be verified."
                            + (adminNote != null ? " Reason: " + adminNote : ""),
                    "BILLING",
                    NotificationSeverity.WARNING,
                    invoice != null ? "INVOICE" : "PAYMENT",
                    invoice != null ? invoice.getId() : saved.getId(),
                    "/client/billing?tab=invoices",
                    "Review billing"
            );
            return new CrmDetailResponse<>(
                    mapper.toPaymentDto(saved),
                    Map.of("canDownloadReceipt", false, "canPrintReceipt", false)
            );
        }

        throw new BusinessRuleException("INVALID_VERIFICATION_ACTION", "Action must be APPROVE or REJECT.");
    }

    @Override
    @Transactional
    public BigDecimal recalculateInvoiceSettlement(Invoice invoice) {
        BigDecimal settledTotal = paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(invoice.getId()).stream()
                .filter(p -> "SETTLED".equalsIgnoreCase(p.getStatus())
                        || "RECONCILED".equalsIgnoreCase(p.getStatus())
                        || "PARTIALLY_REFUNDED".equalsIgnoreCase(p.getStatus()))
                .map(p -> {
                    BigDecimal refunded = p.getRefundedAmount() != null ? p.getRefundedAmount() : BigDecimal.ZERO;
                    return p.getAmount().subtract(refunded).max(BigDecimal.ZERO);
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        if (settledTotal.compareTo(invoice.getGrandTotal()) > 0) {
            log.warn("Settled payment total {} exceeds grandTotal {} for invoice {} ({}); review for duplicate/overpayment refund.",
                    settledTotal, invoice.getGrandTotal(), invoice.getInvoiceNumber(), invoice.getId());
        }
        BigDecimal balanceDue = invoice.getGrandTotal().subtract(settledTotal).max(BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);

        invoice.setPaidAmount(settledTotal);
        invoice.setBalanceDue(balanceDue);
        invoice.setPaymentStatus(balanceDue.compareTo(BigDecimal.ZERO) == 0
                ? PaymentStatus.PAID
                : (settledTotal.compareTo(BigDecimal.ZERO) > 0 ? PaymentStatus.PARTIALLY_PAID : PaymentStatus.UNPAID));
        invoiceRepository.save(invoice);
        return balanceDue;
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentListResponse listPayments(String search, String status, Integer page, Integer pageSize) {
        return listPayments(search, status, null, null, page, pageSize);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentListResponse listPayments(
            String search,
            String status,
            LocalDate dateFrom,
            LocalDate dateTo,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "paidAt", "desc", "paidAt");
        Specification<Payment> spec = buildPaymentSpecification(search, status, dateFrom, dateTo);
        Page<Payment> springPage = paymentRepository.findAll(spec, pageable);

        List<PaymentDto> items = springPage.getContent().stream()
                .map(mapper::toPaymentDto)
                .toList();

        return new PaymentListResponse(
                items,
                computeOverallSummary(),
                springPage.getNumber() + 1,
                springPage.getSize(),
                springPage.getTotalElements(),
                Math.max(1, springPage.getTotalPages())
        );
    }

    private Invoice findInvoiceOrThrow(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
    }

    private Organization resolveOrganization(InvoiceCreateRequest request) {
        Long orgId = request.organizationId() != null ? request.organizationId() : request.clientId();
        if (orgId != null) {
            return organizationRepository.findByIdAndDeletedAtIsNull(orgId)
                    .orElseThrow(() -> new ResourceNotFoundException("Client organization not found."));
        }
        String clientName = helper.trimToNull(request.clientName());
        if (clientName == null) {
            throw new BusinessRuleException("CLIENT_REQUIRED", "Provide organizationId, clientId, or clientName.");
        }
        return organizationRepository.findFirstByNameIgnoreCaseAndDeletedAtIsNull(clientName)
                .orElseGet(() -> {
                    Organization created = new Organization();
                    created.setName(clientName);
                    created.setIndustry("Technology Services");
                    created.setStatus(OrganizationStatus.ACTIVE);
                    created.setAccountOwner(helper.getCurrentActorOrNull());
                    return organizationRepository.save(created);
                });
    }

    private BillingSummaryDto computeOverallSummary() {
        BigDecimal totalInvoiced = BigDecimal.ZERO;
        BigDecimal totalPaid = BigDecimal.ZERO;
        BigDecimal outstanding = BigDecimal.ZERO;
        long overdueCount = 0;
        String currency = "INR";

        for (Invoice inv : invoiceRepository.findAll()) {
            if (inv.getPaymentStatus() == PaymentStatus.DRAFT
                    || inv.getPaymentStatus() == PaymentStatus.VOID
                    || inv.getPaymentStatus() == PaymentStatus.CANCELLED) {
                continue;
            }
            currency = inv.getCurrency();
            totalInvoiced = totalInvoiced.add(inv.getGrandTotal());
            totalPaid = totalPaid.add(inv.getPaidAmount());
            outstanding = outstanding.add(inv.getBalanceDue());
            if (inv.getPaymentStatus() == PaymentStatus.OVERDUE) {
                overdueCount++;
            }
        }

        BigDecimal totalRefunded = BigDecimal.ZERO;
        long successfulCount = 0;
        long failedCount = 0;
        long pendingCount = 0;
        for (Payment p : paymentRepository.findAll()) {
            String st = p.getStatus() != null ? p.getStatus().toUpperCase() : "";
            if ("SETTLED".equals(st) || "RECONCILED".equals(st) || "PARTIALLY_REFUNDED".equals(st)) {
                successfulCount++;
            } else if ("FAILED".equals(st) || "REJECTED".equals(st)) {
                failedCount++;
            } else if ("PENDING".equals(st) || "PENDING_VERIFICATION".equals(st)) {
                pendingCount++;
            }
            if (p.getRefundedAmount() != null) {
                totalRefunded = totalRefunded.add(p.getRefundedAmount());
            }
        }

        return new BillingSummaryDto(
                currency,
                totalInvoiced.setScale(2, RoundingMode.HALF_UP),
                totalPaid.setScale(2, RoundingMode.HALF_UP),
                outstanding.setScale(2, RoundingMode.HALF_UP),
                overdueCount,
                totalRefunded.setScale(2, RoundingMode.HALF_UP),
                successfulCount,
                failedCount,
                pendingCount,
                "Backend authoritative"
        );
    }

    @Override
    @Transactional
    public void deleteInvoice(Long id, String ipAddress) {
        Invoice invoice = invoiceRepository.findLockedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found."));
        boolean hasRecordedPayments = (invoice.getPaidAmount() != null && invoice.getPaidAmount().compareTo(BigDecimal.ZERO) > 0)
                || !paymentRepository.findByInvoiceIdOrderByPaidAtDescIdDesc(id).isEmpty();
        if (hasRecordedPayments) {
            throw new BusinessRuleException(
                    "CANNOT_DELETE_PAID_INVOICE",
                    "Invoices with recorded payments cannot be deleted."
            );
        }
        financeIntegrationService.onInvoiceVoidedOrDeleted(invoice, "Invoice deleted");
        invoiceRepository.delete(invoice);
        helper.audit("INVOICE_DELETED", "INVOICE", id, ipAddress);
    }

    private Specification<Invoice> buildInvoiceSpecification(String search, String paymentStatus) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (paymentStatus != null && !paymentStatus.isBlank() && !"ALL".equalsIgnoreCase(paymentStatus)) {
                try {
                    predicates.add(cb.equal(
                            root.get("paymentStatus"),
                            PaymentStatus.valueOf(paymentStatus.trim().toUpperCase())
                    ));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("invoiceNumber")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("organization").get("name")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private Specification<Payment> buildPaymentSpecification(
            String search,
            String status,
            LocalDate dateFrom,
            LocalDate dateTo
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                predicates.add(cb.equal(cb.upper(root.get("status")), status.trim().toUpperCase()));
            }
            if (dateFrom != null) {
                predicates.add(cb.greaterThanOrEqualTo(
                        root.get("paidAt"),
                        dateFrom.atStartOfDay(ZoneOffset.UTC).toInstant()
                ));
            }
            if (dateTo != null) {
                predicates.add(cb.lessThan(
                        root.get("paidAt"),
                        dateTo.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant()
                ));
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("receiptNumber")), pattern),
                        cb.like(cb.lower(root.get("referenceNumber")), pattern),
                        cb.like(cb.lower(root.get("methodLabel")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("razorpayOrderId"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("razorpayPaymentId"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("stripeCheckoutSessionId"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("stripePaymentIntentId"), "")), pattern),
                        cb.like(cb.lower(root.get("organization").get("name")), pattern),
                        cb.like(cb.lower(root.join("invoice", JoinType.LEFT).get("invoiceNumber")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private String generateUniqueInvoiceNumber() {
        String code = CodeGenerator.nextPrefixedCode("INV", invoiceRepository.count() + 1L);
        while (invoiceRepository.existsByInvoiceNumberIgnoreCase(code)) {
            code = CodeGenerator.nextPrefixedCode("INV", invoiceRepository.count() + 1L);
        }
        return code;
    }

    private String generateUniqueReceiptNumber() {
        String code = CodeGenerator.nextPrefixedCode("RCPT", paymentRepository.count() + 1L);
        while (paymentRepository.existsByReceiptNumberIgnoreCase(code)) {
            code = CodeGenerator.nextPrefixedCode("RCPT", paymentRepository.count() + 1L);
        }
        return code;
    }
}
