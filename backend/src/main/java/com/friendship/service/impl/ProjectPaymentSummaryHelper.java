package com.friendship.service.impl;

import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Computes per-project budget, advance paid, invoice paid, total paid, and remaining payment due
 * across both invoice-linked payments and direct/advance organization payments.
 */
@Component
@RequiredArgsConstructor
public class ProjectPaymentSummaryHelper {

    private static final Set<String> SETTLED_STATUSES = Set.of(
            "SETTLED",
            "RECONCILED",
            "PARTIALLY_REFUNDED",
            "REFUNDED"
    );

    private final PaymentRepository paymentRepository;
    private final ProjectRepository projectRepository;

    public record ProjectPaymentSummary(
            BigDecimal advancePaidAmount,
            BigDecimal invoicePaidAmount,
            BigDecimal paidAmount,
            BigDecimal remainingAmount,
            BigDecimal pendingVerificationAmount
    ) {
        public static final ProjectPaymentSummary EMPTY = new ProjectPaymentSummary(
                BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                null,
                BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
        );
    }

    @Transactional(readOnly = true)
    public ProjectPaymentSummary summarizeForProject(Project project) {
        if (project == null || project.getId() == null) {
            return ProjectPaymentSummary.EMPTY;
        }
        return summarizeByProjects(List.of(project)).getOrDefault(project.getId(), ProjectPaymentSummary.EMPTY);
    }

    @Transactional(readOnly = true)
    public Map<Long, ProjectPaymentSummary> summarizeByProjects(Collection<Project> projects) {
        if (projects == null || projects.isEmpty()) {
            return Map.of();
        }

        Map<Long, List<Project>> orgProjectsMap = new LinkedHashMap<>();
        Set<Long> orgIds = new java.util.LinkedHashSet<>();
        for (Project p : projects) {
            if (p != null && p.getId() != null && p.getOrganization() != null) {
                orgIds.add(p.getOrganization().getId());
            }
        }
        for (Long orgId : orgIds) {
            List<Project> allOrgProjects = projectRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(orgId)
                    .stream()
                    .sorted(Comparator.comparing(Project::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                            .thenComparing(Project::getId))
                    .toList();
            orgProjectsMap.put(orgId, allOrgProjects);
        }

        Map<Long, ProjectPaymentSummary> result = new LinkedHashMap<>();
        for (Map.Entry<Long, List<Project>> entry : orgProjectsMap.entrySet()) {
            Long orgId = entry.getKey();
            List<Project> orgProjects = entry.getValue();
            List<Payment> orgPayments = paymentRepository.findByOrganizationIdOrderByPaidAtAscIdAsc(orgId);
            result.putAll(computeOrgProjects(orgProjects, orgPayments));
        }
        return result;
    }

    private Map<Long, ProjectPaymentSummary> computeOrgProjects(List<Project> orgProjects, List<Payment> orgPayments) {
        Map<Long, BigDecimal> advanceByProject = new HashMap<>();
        Map<Long, BigDecimal> invoiceByProject = new HashMap<>();
        Map<Long, BigDecimal> pendingByProject = new HashMap<>();
        for (Project p : orgProjects) {
            advanceByProject.put(p.getId(), BigDecimal.ZERO);
            invoiceByProject.put(p.getId(), BigDecimal.ZERO);
            pendingByProject.put(p.getId(), BigDecimal.ZERO);
        }

        BigDecimal unlinkedAdvancePool = BigDecimal.ZERO;
        BigDecimal unlinkedPendingPool = BigDecimal.ZERO;

        for (Payment payment : orgPayments) {
            String status = payment.getStatus() != null ? payment.getStatus().trim().toUpperCase() : "";
            BigDecimal netAmount = netPaymentAmount(payment);
            if ("PENDING_VERIFICATION".equals(status)) {
                Long explicitProjectId = resolveExplicitProjectId(payment);
                if (explicitProjectId != null && pendingByProject.containsKey(explicitProjectId)) {
                    pendingByProject.merge(explicitProjectId, netAmount, BigDecimal::add);
                } else if (payment.getInvoice() == null && payment.getProject() == null) {
                    unlinkedPendingPool = unlinkedPendingPool.add(netAmount);
                }
                continue;
            }
            if (!SETTLED_STATUSES.contains(status) || netAmount.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }

            if (payment.getInvoice() != null) {
                Project invProject = payment.getInvoice().getProject();
                if (invProject != null && invoiceByProject.containsKey(invProject.getId())) {
                    invoiceByProject.merge(invProject.getId(), netAmount, BigDecimal::add);
                }
            } else if (payment.getProject() != null && advanceByProject.containsKey(payment.getProject().getId())) {
                advanceByProject.merge(payment.getProject().getId(), netAmount, BigDecimal::add);
            } else if (payment.getProject() == null) {
                unlinkedAdvancePool = unlinkedAdvancePool.add(netAmount);
            }
        }

        // Allocate organization-level direct/advance payments across org projects
        if (!orgProjects.isEmpty() && unlinkedAdvancePool.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal remainingPool = unlinkedAdvancePool;
            for (Project p : orgProjects) {
                if (remainingPool.compareTo(BigDecimal.ZERO) <= 0) {
                    break;
                }
                BigDecimal budget = p.getBudgetAmount();
                BigDecimal alreadyPaid = advanceByProject.get(p.getId()).add(invoiceByProject.get(p.getId()));
                if (budget != null && budget.compareTo(BigDecimal.ZERO) > 0) {
                    BigDecimal capacity = budget.subtract(alreadyPaid).max(BigDecimal.ZERO);
                    BigDecimal allocated = remainingPool.min(capacity);
                    if (allocated.compareTo(BigDecimal.ZERO) > 0) {
                        advanceByProject.merge(p.getId(), allocated, BigDecimal::add);
                        remainingPool = remainingPool.subtract(allocated);
                    }
                }
            }
            if (remainingPool.compareTo(BigDecimal.ZERO) > 0) {
                advanceByProject.merge(orgProjects.get(0).getId(), remainingPool, BigDecimal::add);
            }
        }

        if (!orgProjects.isEmpty() && unlinkedPendingPool.compareTo(BigDecimal.ZERO) > 0) {
            pendingByProject.merge(orgProjects.get(0).getId(), unlinkedPendingPool, BigDecimal::add);
        }

        Map<Long, ProjectPaymentSummary> summaries = new LinkedHashMap<>();
        for (Project p : orgProjects) {
            BigDecimal adv = scale2(advanceByProject.get(p.getId()));
            BigDecimal inv = scale2(invoiceByProject.get(p.getId()));
            BigDecimal totalPaid = scale2(adv.add(inv));
            BigDecimal pending = scale2(pendingByProject.get(p.getId()));
            BigDecimal remaining = p.getBudgetAmount() != null
                    ? scale2(p.getBudgetAmount().subtract(totalPaid).max(BigDecimal.ZERO))
                    : null;
            summaries.put(p.getId(), new ProjectPaymentSummary(adv, inv, totalPaid, remaining, pending));
        }
        return summaries;
    }

    private Long resolveExplicitProjectId(Payment payment) {
        if (payment.getInvoice() != null && payment.getInvoice().getProject() != null) {
            return payment.getInvoice().getProject().getId();
        }
        return payment.getProject() != null ? payment.getProject().getId() : null;
    }

    public static boolean isSettledStatus(String status) {
        return status != null && SETTLED_STATUSES.contains(status.trim().toUpperCase());
    }

    public static BigDecimal netPaymentAmount(Payment payment) {
        BigDecimal amount = payment.getAmount() != null ? payment.getAmount() : BigDecimal.ZERO;
        BigDecimal refunded = payment.getRefundedAmount() != null ? payment.getRefundedAmount() : BigDecimal.ZERO;
        return amount.subtract(refunded).max(BigDecimal.ZERO);
    }

    private BigDecimal scale2(BigDecimal value) {
        return (value != null ? value : BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
    }
}
