package com.friendship.repository;

import com.friendship.entity.Payment;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {

    boolean existsByReceiptNumberIgnoreCase(String receiptNumber);

    boolean existsByOrganizationId(Long organizationId);

    Optional<Payment> findByIdempotencyKey(String idempotencyKey);

    Optional<Payment> findByClientReferenceKey(String clientReferenceKey);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.invoice.id = :invoiceId and upper(p.status) = 'PENDING'")
    BigDecimal sumPendingAmountByInvoiceId(@Param("invoiceId") Long invoiceId);

    @Query("select coalesce(sum(p.amount - coalesce(p.refundedAmount, 0)), 0) from Payment p where upper(p.status) in ('SETTLED', 'RECONCILED', 'PARTIALLY_REFUNDED', 'REFUNDED')")
    BigDecimal sumNetCollectedSettledPayments();

    @Query("select p from Payment p where upper(p.status) = 'PENDING' and p.createdAt < :cutoff")
    List<Payment> findStalePendingPayments(@Param("cutoff") Instant cutoff);

    List<Payment> findByInvoiceIdOrderByPaidAtDescIdDesc(Long invoiceId);

    List<Payment> findByOrganizationIdInOrderByPaidAtDescIdDesc(List<Long> organizationIds);

    List<Payment> findByOrganizationIdOrderByPaidAtAscIdAsc(Long organizationId);

    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);

    Optional<Payment> findByRazorpayPaymentId(String razorpayPaymentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.razorpayOrderId = :orderId")
    Optional<Payment> findLockedByRazorpayOrderId(@Param("orderId") String orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findLockedById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.razorpayPaymentId = :rpPaymentId")
    Optional<Payment> findLockedByRazorpayPaymentId(@Param("rpPaymentId") String rpPaymentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.stripeCheckoutSessionId = :sessionId")
    Optional<Payment> findLockedByStripeCheckoutSessionId(@Param("sessionId") String sessionId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.stripePaymentIntentId = :paymentIntentId")
    Optional<Payment> findLockedByStripePaymentIntentId(@Param("paymentIntentId") String paymentIntentId);
}
