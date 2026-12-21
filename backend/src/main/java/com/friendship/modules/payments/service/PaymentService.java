package com.friendship.modules.payments.service;

import com.friendship.dto.response.BillingResponses.PaymentListResponse;
import com.friendship.modules.payments.dto.AdminPaymentsSummaryDto;
import com.friendship.modules.payments.dto.CreatePaymentRequest;
import com.friendship.modules.payments.dto.CreatePaymentResponse;
import com.friendship.modules.payments.dto.CreateStripeCheckoutRequest;
import com.friendship.modules.payments.dto.CreateStripeCheckoutResponse;
import com.friendship.modules.payments.dto.PaymentStatusResponse;
import com.friendship.modules.payments.dto.RefundPaymentRequest;
import com.friendship.modules.payments.dto.VerifyPaymentRequest;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface PaymentService {

    CreatePaymentResponse createOrder(CreatePaymentRequest request, String ipAddress);

    CreateStripeCheckoutResponse createStripeCheckoutSession(CreateStripeCheckoutRequest request, String ipAddress);

    PaymentStatusResponse verifyPayment(VerifyPaymentRequest request, String ipAddress);

    PaymentStatusResponse getPaymentStatus(Long paymentId);

    List<PaymentStatusResponse> getPaymentHistoryByOrderId(Long invoiceId);

    Map<String, String> handleRazorpayWebhook(String rawPayload, String signature, String eventIdHeader);

    Map<String, String> handleStripeWebhook(String rawPayload, String signatureHeader);

    PaymentStatusResponse refundPayment(Long paymentId, RefundPaymentRequest request, String ipAddress);

    PaymentStatusResponse cancelPendingPayment(Long paymentId, String ipAddress);

    void reconcileStalePendingPayments();

    AdminPaymentsSummaryDto getAdminPaymentsSummary();

    PaymentListResponse listAdminTransactions(
            String search,
            String status,
            LocalDate dateFrom,
            LocalDate dateTo,
            Integer page,
            Integer pageSize
    );

    byte[] exportAdminTransactionsCsv(String search, String status, LocalDate dateFrom, LocalDate dateTo);
}
