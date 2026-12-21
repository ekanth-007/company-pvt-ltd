package com.friendship.service.impl;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CompanyWorkflowRequests.ExpenseStatusPatchRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ExpenseUpsertRequest;
import com.friendship.dto.response.CompanyWorkflowResponses.ExpenseDto;
import com.friendship.entity.Expense;
import com.friendship.entity.Project;
import com.friendship.enums.ExpenseStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.modules.finance.enums.FinanceExpenseApprovalStatus;
import com.friendship.modules.finance.enums.FinanceExpensePaymentStatus;
import com.friendship.modules.finance.repository.ExpenseRecordRepository;
import com.friendship.modules.finance.service.FinanceIntegrationService;
import com.friendship.repository.ExpenseRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.service.ExpenseService;
import com.friendship.util.CodeGenerator;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ExpenseServiceImpl implements ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ProjectRepository projectRepository;
    private final CrmLookupHelper helper;
    private final FinanceIntegrationService financeIntegrationService;
    private final ExpenseRecordRepository expenseRecordRepository;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ExpenseDto> listExpenses(
            String search,
            String category,
            String status,
            Long projectId,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "expenseDate", "desc", "expenseDate");
        Specification<Expense> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (projectId != null) {
                predicates.add(cb.equal(root.get("project").get("id"), projectId));
            }
            if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
                predicates.add(cb.equal(cb.upper(root.get("category")), category.trim().toUpperCase()));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), ExpenseStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("expenseCode")), pattern),
                        cb.like(cb.lower(root.get("category")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<ExpenseDto> mapped = expenseRepository.findAll(spec, pageable).map(this::toDto);
        BigDecimal totalAmount = expenseRepository.findAll(spec).stream()
                .map(Expense::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return PagedResponse.of(mapped, Map.of("canCreate", true, "canManage", true),
                Map.of("totalAmount", totalAmount), Map.of());
    }

    @Override
    @Transactional
    public ExpenseDto createExpense(ExpenseUpsertRequest request, String ipAddress) {
        Project project = request.projectId() != null
                ? projectRepository.findByIdAndDeletedAtIsNull(request.projectId())
                        .orElseThrow(() -> new ResourceNotFoundException("Project not found."))
                : null;

        Expense exp = new Expense();
        exp.setExpenseCode(CodeGenerator.nextPrefixedCode("EXP", expenseRepository.count() + 1));
        exp.setProject(project);
        exp.setCategory(request.category().trim().toUpperCase());
        exp.setTitle(request.title().trim());
        exp.setAmount(request.amount());
        exp.setCurrency(helper.firstNonBlank(request.currency(), "INR").toUpperCase());
        exp.setExpenseDate(request.expenseDate());
        exp.setRecordedBy(helper.getCurrentActorOrNull());
        exp.setStatus(request.status() != null ? request.status() : ExpenseStatus.RECORDED);
        exp.setNotes(helper.trimToNull(request.notes()));
        Expense saved = expenseRepository.save(exp);
        financeIntegrationService.onLegacyExpenseSynced(saved);
        helper.audit("EXPENSE_CREATED", "EXPENSE", saved.getId(), ipAddress);
        return toDto(saved);
    }

    @Override
    @Transactional
    public ExpenseDto updateExpenseStatus(Long id, ExpenseStatusPatchRequest request, String ipAddress) {
        Expense exp = expenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found."));
        exp.setStatus(request.status());
        if (request.notes() != null) {
            exp.setNotes(helper.trimToNull(request.notes()));
        }
        Expense saved = expenseRepository.save(exp);
        financeIntegrationService.onLegacyExpenseSynced(saved);
        helper.audit("EXPENSE_STATUS_UPDATED", "EXPENSE", saved.getId(), ipAddress);
        return toDto(saved);
    }

    @Override
    @Transactional
    public void deleteExpense(Long id, String ipAddress) {
        Expense exp = expenseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Expense not found."));
        var syncedRecord = expenseRecordRepository.findByLegacyExpenseId(exp.getId()).orElse(null);
        boolean isPosted = exp.getStatus() == ExpenseStatus.APPROVED
                || (syncedRecord != null && (syncedRecord.getAccrualTxnId() != null
                        || syncedRecord.getPaymentTxnId() != null
                        || syncedRecord.getApprovalStatus() != FinanceExpenseApprovalStatus.DRAFT
                        || syncedRecord.getPaymentStatus() != FinanceExpensePaymentStatus.UNPAID));
        if (isPosted) {
            throw new BusinessRuleException(
                    "POSTED_EXPENSE_CANNOT_BE_DELETED",
                    "Approved or posted expenses cannot be hard-deleted; use Finance & Accounts reversal instead."
            );
        }
        if (syncedRecord != null) {
            expenseRecordRepository.delete(syncedRecord);
        }
        expenseRepository.delete(exp);
        helper.audit("EXPENSE_DELETED", "EXPENSE", id, ipAddress);
    }

    private ExpenseDto toDto(Expense e) {
        return new ExpenseDto(
                e.getId(),
                e.getExpenseCode(),
                e.getProject() != null ? e.getProject().getId() : null,
                e.getProject() != null ? e.getProject().getName() : null,
                e.getCategory(),
                e.getTitle(),
                e.getAmount(),
                e.getCurrency(),
                e.getExpenseDate(),
                e.getRecordedBy() != null ? e.getRecordedBy().getId() : null,
                e.getRecordedBy() != null ? e.getRecordedBy().getFullName() : null,
                e.getStatus().name(),
                e.getNotes(),
                e.getCreatedAt(),
                e.getUpdatedAt()
        );
    }
}
