package com.friendship.modules.payments.repository;

import com.friendship.modules.payments.entity.PaymentRefund;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRefundRepository extends JpaRepository<PaymentRefund, Long> {

    List<PaymentRefund> findByPaymentIdOrderByCreatedAtDescIdDesc(Long paymentId);

    Optional<PaymentRefund> findByRazorpayRefundId(String razorpayRefundId);

    Optional<PaymentRefund> findByStripeRefundId(String stripeRefundId);
}
