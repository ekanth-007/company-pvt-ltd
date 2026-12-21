package com.friendship.modules.finance.config;

import com.friendship.modules.finance.service.FinanceIntegrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Idempotently syncs any pre-V18 invoices, settled payments, refunds, and legacy expenses
 * into the double-entry financial ledger on application boot.
 */
@Component
@Order(10)
@RequiredArgsConstructor
public class FinanceBackfillInitializer implements CommandLineRunner {

    private final FinanceIntegrationService financeIntegrationService;

    @Override
    public void run(String... args) {
        financeIntegrationService.backfillLegacyRecords();
    }
}
