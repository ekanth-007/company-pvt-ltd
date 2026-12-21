package com.friendship.modules.payments.service;

import com.friendship.exception.BusinessRuleException;
import com.friendship.modules.payments.config.RazorpayProperties;
import com.razorpay.Order;
import com.razorpay.Payment;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Refund;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class RazorpayServiceImpl implements RazorpayService {

    private final RazorpayProperties properties;
    private volatile RazorpayClient cachedClient;
    private volatile String cachedClientKeyPair;

    @Override
    public RazorpayOrderResult createOrder(
            long amountInPaise,
            String currency,
            String receipt,
            Map<String, String> notes
    ) {
        try {
            RazorpayClient client = requireClient();
            JSONObject request = new JSONObject();
            request.put("amount", amountInPaise);
            request.put("currency", currency);
            request.put("receipt", receipt);
            request.put("payment_capture", 1);
            if (notes != null && !notes.isEmpty()) {
                request.put("notes", new JSONObject(notes));
            }
            Order order = client.orders.create(request);
            long amount = toLong(order.get("amount"));
            return new RazorpayOrderResult(
                    stringOrNull(order.get("id")),
                    amount,
                    stringOrNull(order.get("currency")),
                    stringOrNull(order.get("status"))
            );
        } catch (RazorpayException ex) {
            log.error("Razorpay createOrder failed: {}", ex.getMessage());
            throw new BusinessRuleException(
                    "RAZORPAY_ORDER_FAILED",
                    "Unable to initialize payment gateway order. Please try again."
            );
        }
    }

    @Override
    public RazorpayPaymentSnapshot fetchPayment(String razorpayPaymentId) {
        try {
            RazorpayClient client = requireClient();
            Payment payment = client.payments.fetch(razorpayPaymentId);
            return new RazorpayPaymentSnapshot(
                    stringOrNull(payment.get("id")),
                    stringOrNull(payment.get("order_id")),
                    toLong(payment.get("amount")),
                    stringOrNull(payment.get("currency")),
                    stringOrNull(payment.get("status")),
                    stringOrNull(payment.get("method")),
                    stringOrNull(payment.get("error_description"))
            );
        } catch (RazorpayException ex) {
            log.error("Razorpay fetchPayment failed for paymentId={}: {}", razorpayPaymentId, ex.getMessage());
            throw new BusinessRuleException(
                    "RAZORPAY_FETCH_FAILED",
                    "Unable to confirm payment status with Razorpay."
            );
        }
    }

    @Override
    public RazorpayRefundResult createRefund(String razorpayPaymentId, long amountInPaise, String reason) {
        try {
            RazorpayClient client = requireClient();
            JSONObject request = new JSONObject();
            request.put("amount", amountInPaise);
            if (reason != null && !reason.isBlank()) {
                request.put("notes", new JSONObject(Map.of("reason", reason.trim())));
            }
            Refund refund = client.payments.refund(razorpayPaymentId, request);
            return new RazorpayRefundResult(
                    stringOrNull(refund.get("id")),
                    toLong(refund.get("amount")),
                    stringOrNull(refund.get("currency")),
                    stringOrNull(refund.get("status"))
            );
        } catch (RazorpayException ex) {
            log.error("Razorpay createRefund failed for paymentId={}: {}", razorpayPaymentId, ex.getMessage());
            throw new BusinessRuleException(
                    "RAZORPAY_REFUND_FAILED",
                    "Unable to process Razorpay refund at the gateway. Please verify transaction status and retry."
            );
        }
    }

    @Override
    public boolean verifyCheckoutSignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {
        if (!properties.isConfigured() || isBlank(razorpayOrderId)
                || isBlank(razorpayPaymentId) || isBlank(razorpaySignature)) {
            return false;
        }
        String payload = razorpayOrderId.trim() + "|" + razorpayPaymentId.trim();
        return matchesHmacSha256(payload, properties.getKeySecret(), razorpaySignature.trim());
    }

    @Override
    public boolean verifyWebhookSignature(String rawPayload, String webhookSignature) {
        if (!properties.isWebhookConfigured() || rawPayload == null || isBlank(webhookSignature)) {
            return false;
        }
        return matchesHmacSha256(rawPayload, properties.getWebhookSecret(), webhookSignature.trim());
    }

    private RazorpayClient requireClient() throws RazorpayException {
        if (!properties.isConfigured()) {
            throw new BusinessRuleException(
                    "RAZORPAY_NOT_CONFIGURED",
                    "Razorpay payment gateway credentials are not configured on the server."
            );
        }
        String pair = properties.getKeyId() + ":" + properties.getKeySecret();
        if (cachedClient == null || !pair.equals(cachedClientKeyPair)) {
            synchronized (this) {
                if (cachedClient == null || !pair.equals(cachedClientKeyPair)) {
                    cachedClient = new RazorpayClient(properties.getKeyId(), properties.getKeySecret());
                    cachedClientKeyPair = pair;
                }
            }
        }
        return cachedClient;
    }

    private boolean matchesHmacSha256(String data, String secret, String actualHex) {
        try {
            Mac sha256Hmac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256Hmac.init(secretKey);
            byte[] hash = sha256Hmac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            String expectedHex = toHexLower(hash);
            return MessageDigest.isEqual(
                    expectedHex.getBytes(StandardCharsets.UTF_8),
                    actualHex.toLowerCase().getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception ex) {
            return false;
        }
    }

    private static String toHexLower(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(Character.forDigit((b >> 4) & 0xF, 16));
            sb.append(Character.forDigit((b & 0xF), 16));
        }
        return sb.toString();
    }

    private static String stringOrNull(Object value) {
        return value != null && !JSONObject.NULL.equals(value) ? String.valueOf(value) : null;
    }

    private static long toLong(Object value) {
        if (value instanceof Number n) {
            return n.longValue();
        }
        return Long.parseLong(String.valueOf(value));
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
