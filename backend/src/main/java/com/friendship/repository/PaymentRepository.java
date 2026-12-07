package com.friendship.repository;

import com.friendship.entity.Payment;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, Long>, JpaSpecificationExecutor<Payment> {

    boolean existsByReceiptNumberIgnoreCase(String receiptNumber);

    List<Payment> findByInvoiceIdOrderByPaidAtDescIdDesc(Long invoiceId);

    List<Payment> findByOrganizationIdInOrderByPaidAtDescIdDesc(List<Long> organizationIds);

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
