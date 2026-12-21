package com.friendship.modules.finance.service;

import com.friendship.entity.Project;
import com.friendship.entity.User;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.modules.finance.entity.FinancialAccount;
import com.friendship.modules.finance.entity.FinancialAuditLog;
import com.friendship.modules.finance.entity.FinancialEntry;
import com.friendship.modules.finance.entity.FinancialTransaction;
import com.friendship.modules.finance.enums.AccountClass;
import com.friendship.modules.finance.enums.EntryType;
import com.friendship.modules.finance.enums.LedgerTransactionType;
import com.friendship.modules.finance.repository.FinancialAccountRepository;
import com.friendship.modules.finance.repository.FinancialAuditLogRepository;
import com.friendship.modules.finance.repository.FinancialEntryRepository;
import com.friendship.modules.finance.repository.FinancialTransactionRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.util.CodeGenerator;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LedgerService {

    private final FinancialAccountRepository accountRepository;
    private final FinancialTransactionRepository transactionRepository;
    private final FinancialEntryRepository entryRepository;
    private final FinancialAuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public record JournalLine(
            FinancialAccount account,
            EntryType entryType,
            BigDecimal amount,
            Project project,
            String memo
    ) {
    }

    @Transactional
    public FinancialTransaction postJournal(
            LedgerTransactionType type,
            String category,
            LocalDate transactionDate,
            String sourceModule,
            Long sourceRecordId,
            FinancialAccount primaryAccount,
            String paymentMethod,
            String idempotencyKey,
            String description,
            List<JournalLine> lines,
            String ipAddress
    ) {
        FinancialTransaction existing = transactionRepository.findByIdempotencyKey(idempotencyKey).orElse(null);
        if (existing != null) {
            return existing;
        }
        if (lines == null || lines.size() < 2) {
            throw new BusinessRuleException("INVALID_LEDGER_ENTRY", "Journal entry requires balanced debit and credit lines.");
        }

        BigDecimal totalDebits = BigDecimal.ZERO;
        BigDecimal totalCredits = BigDecimal.ZERO;
        for (JournalLine line : lines) {
            if (line.amount() == null || line.amount().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessRuleException("INVALID_LEDGER_AMOUNT", "Journal line amounts must be positive.");
            }
            BigDecimal scaled = line.amount().setScale(2, RoundingMode.HALF_UP);
            if (line.entryType() == EntryType.DEBIT) {
                totalDebits = totalDebits.add(scaled);
            } else {
                totalCredits = totalCredits.add(scaled);
            }
        }
        if (totalDebits.compareTo(totalCredits) != 0) {
            throw new BusinessRuleException(
                    "UNBALANCED_LEDGER_ENTRY",
                    "Double-entry invariant violated: Total Debits (" + totalDebits + ") != Total Credits (" + totalCredits + ")."
            );
        }

        // Acquire PESSIMISTIC_WRITE locks on all distinct accounts in ascending ID order to prevent lost updates & AB-BA deadlocks.
        List<Long> accountIds = lines.stream()
                .map(l -> l.account().getId())
                .distinct()
                .sorted()
                .toList();
        List<FinancialAccount> lockedList = accountRepository.findLockedByIdsOrderByIdAsc(accountIds);
        Map<Long, FinancialAccount> lockedAccounts = new LinkedHashMap<>();
        for (FinancialAccount acc : lockedList) {
            lockedAccounts.put(acc.getId(), acc);
        }

        User actor = resolveActor();
        FinancialTransaction txn = new FinancialTransaction();
        txn.setTransactionNumber(nextUniqueTxnNumber());
        txn.setTransactionType(type);
        txn.setCategory(category);
        txn.setAmount(totalDebits);
        txn.setCurrency("INR");
        txn.setTransactionDate(transactionDate != null ? transactionDate : LocalDate.now());
        txn.setSourceModule(sourceModule);
        txn.setSourceRecordId(sourceRecordId);
        txn.setPrimaryAccount(primaryAccount);
        txn.setPaymentMethod(paymentMethod);
        txn.setStatus("POSTED");
        txn.setIdempotencyKey(idempotencyKey);
        txn.setDescription(description != null && !description.isBlank() ? description : type.name());
        txn.setCreatedBy(actor);
        FinancialTransaction savedTxn = transactionRepository.save(txn);

        List<FinancialEntry> entries = new ArrayList<>();
        for (JournalLine line : lines) {
            FinancialAccount account = lockedAccounts.get(line.account().getId());
            if (account == null) {
                throw new ResourceNotFoundException("Ledger account not found.");
            }
            BigDecimal amt = line.amount().setScale(2, RoundingMode.HALF_UP);

            FinancialEntry entry = new FinancialEntry();
            entry.setTransaction(savedTxn);
            entry.setAccount(account);
            entry.setProject(line.project());
            entry.setEntryType(line.entryType());
            entry.setAmount(amt);
            entry.setLineMemo(line.memo());
            entries.add(entry);

            applyBalanceDelta(account, line.entryType(), amt);
            accountRepository.save(account);
        }
        entryRepository.saveAll(entries);

        recordAudit(
                "LEDGER_POSTED",
                "FINANCIAL_TRANSACTION",
                String.valueOf(savedTxn.getId()),
                null,
                "{\"txnNumber\":\"" + savedTxn.getTransactionNumber() + "\",\"type\":\"" + type + "\",\"amount\":" + totalDebits + "}",
                ipAddress
        );
        return savedTxn;
    }

    @Transactional
    public FinancialTransaction reverseTransaction(Long transactionId, String reason, String ipAddress) {
        FinancialTransaction original = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new ResourceNotFoundException("Financial transaction not found."));
        if ("REVERSED".equalsIgnoreCase(original.getStatus())) {
            throw new BusinessRuleException("ALREADY_REVERSED", "This financial transaction has already been reversed.");
        }

        List<FinancialEntry> originalEntries = entryRepository.findByTransactionIdOrderByIdAsc(original.getId());
        List<JournalLine> reversalLines = originalEntries.stream()
                .map(e -> new JournalLine(
                        e.getAccount(),
                        e.getEntryType() == EntryType.DEBIT ? EntryType.CREDIT : EntryType.DEBIT,
                        e.getAmount(),
                        e.getProject(),
                        "Reversal of " + original.getTransactionNumber() + (reason != null ? ": " + reason : "")
                ))
                .toList();

        original.setStatus("REVERSED");
        transactionRepository.save(original);

        FinancialTransaction reversal = postJournal(
                LedgerTransactionType.REVERSAL,
                original.getCategory(),
                LocalDate.now(),
                original.getSourceModule(),
                original.getSourceRecordId(),
                original.getPrimaryAccount(),
                original.getPaymentMethod(),
                "REV-" + original.getIdempotencyKey(),
                "Reversal of " + original.getTransactionNumber() + (reason != null ? " — " + reason : ""),
                reversalLines,
                ipAddress
        );
        reversal.setReversedTransactionId(original.getId());
        return transactionRepository.save(reversal);
    }

    @Transactional
    public void reverseByIdempotencyKeyIfActive(String idempotencyKey, String reason, String ipAddress) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            return;
        }
        transactionRepository.findByIdempotencyKey(idempotencyKey).ifPresent(original -> {
            if (!"REVERSED".equalsIgnoreCase(original.getStatus())) {
                reverseTransaction(original.getId(), reason, ipAddress);
            }
        });
    }

    @Transactional
    public void recordAudit(
            String action,
            String entityType,
            String entityId,
            String beforeJson,
            String afterJson,
            String ipAddress
    ) {
        FinancialAuditLog log = new FinancialAuditLog();
        log.setActorUser(resolveActor());
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setBeforeJson(beforeJson);
        log.setAfterJson(afterJson);
        log.setIpAddress(ipAddress);
        auditLogRepository.save(log);
    }

    public FinancialAccount requireSystemAccount(String accountCode) {
        return accountRepository.findByAccountCode(accountCode)
                .orElseThrow(() -> new ResourceNotFoundException("System ledger account missing: " + accountCode));
    }

    public FinancialAccount resolvePreferredCashAccount(String methodLabel, Long preferredAccountId) {
        if (preferredAccountId != null) {
            FinancialAccount chosen = accountRepository.findById(preferredAccountId)
                    .orElseThrow(() -> new ResourceNotFoundException("Selected financial account not found."));
            if (!chosen.isCashAccount()) {
                throw new BusinessRuleException("INVALID_CASH_ACCOUNT", "Selected account must be a bank, cash, or clearing account.");
            }
            return chosen;
        }
        String m = methodLabel != null ? methodLabel.toLowerCase() : "";
        if (m.contains("cash")) {
            return requireSystemAccount("1000");
        }
        if (m.contains("razorpay") || m.contains("stripe") || m.contains("gateway")) {
            return requireSystemAccount("1020");
        }
        return requireSystemAccount("1010");
    }

    private void applyBalanceDelta(FinancialAccount account, EntryType entryType, BigDecimal amount) {
        boolean debitNormal = account.getAccountClass() == AccountClass.ASSET
                || account.getAccountClass() == AccountClass.EXPENSE;
        BigDecimal delta = (debitNormal == (entryType == EntryType.DEBIT)) ? amount : amount.negate();
        account.setCurrentBalance(account.getCurrentBalance().add(delta));
    }

    private String nextUniqueTxnNumber() {
        return CodeGenerator.nextPrefixedCode("TXN", transactionRepository.count() + 1L);
    }

    private User resolveActor() {
        return SecurityUtils.getCurrentUser()
                .flatMap(d -> userRepository.findByIdAndDeletedAtIsNull(d.getId()))
                .orElse(null);
    }
}
