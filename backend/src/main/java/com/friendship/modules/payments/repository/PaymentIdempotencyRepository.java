package com.friendship.modules.payments.repository;

import com.friendship.modules.payments.entity.PaymentIdempotencyRecord;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentIdempotencyRepository extends JpaRepository<PaymentIdempotencyRecord, Long> {

    Optional<PaymentIdempotencyRecord> findByScopeAndIdempotencyKey(String scope, String idempotencyKey);
}
