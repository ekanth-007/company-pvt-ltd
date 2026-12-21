package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.IncomeRecord;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IncomeRecordRepository extends JpaRepository<IncomeRecord, Long> {

    Optional<IncomeRecord> findByPaymentId(Long paymentId);

    List<IncomeRecord> findByInvoiceIdAndPaymentIsNull(Long invoiceId);

    List<IncomeRecord> findAllByOrderByIncomeDateDescIdDesc();

    List<IncomeRecord> findByIncomeDateBetweenOrderByIncomeDateDescIdDesc(LocalDate fromDate, LocalDate toDate);
}
