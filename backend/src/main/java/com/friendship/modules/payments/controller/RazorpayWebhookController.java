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
@Tag(name = "Razorpay Webhook", description = "HMAC-SHA256 verified idempotent webhook receiver for Razorpay payment and refund events")
public class RazorpayWebhookController {

    private final PaymentService paymentService;

    @PostMapping("/razorpay")
    @Operation(summary = "Receive and verify Razorpay payment/refund webhook events")
    public ResponseEntity<Map<String, String>> receiveRazorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestHeader(value = "X-Razorpay-Event-Id", required = false) String eventIdHeader
    ) {
        return ResponseEntity.ok(paymentService.handleRazorpayWebhook(rawPayload, signature, eventIdHeader));
    }
}
