package com.friendship.modules.payments.repository;

import com.friendship.modules.payments.entity.PaymentWebhookEvent;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentWebhookRepository extends JpaRepository<PaymentWebhookEvent, Long> {

    Optional<PaymentWebhookEvent> findByRazorpayEventId(String razorpayEventId);

    Optional<PaymentWebhookEvent> findByStripeEventId(String stripeEventId);
}
