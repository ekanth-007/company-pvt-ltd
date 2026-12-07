package com.friendship.modules.payments.controller;

import com.friendship.modules.payments.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/payments/webhook")
@RequiredArgsConstructor
@Tag(name = "Stripe Webhook", description = "HMAC-SHA256 verified idempotent webhook receiver for Stripe Checkout, PaymentIntent, and Refund events")
public class StripeWebhookController {

    private final PaymentService paymentService;

    @PostMapping("/stripe")
    @Operation(summary = "Receive and verify Stripe payment/refund webhook events")
    public ResponseEntity<Map<String, String>> receiveStripeWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "Stripe-Signature", required = false) String signature
    ) {
        return ResponseEntity.ok(paymentService.handleStripeWebhook(rawPayload, signature));
    }
}
