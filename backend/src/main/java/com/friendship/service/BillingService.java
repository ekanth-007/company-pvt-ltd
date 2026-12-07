package com.friendship.service;

import com.friendship.dto.request.BillingRequests.InvoiceCreateRequest;
import com.friendship.dto.request.BillingRequests.InvoiceStatusPatchRequest;
import com.friendship.dto.request.BillingRequests.PaymentRecordRequest;
import com.friendship.dto.request.BillingRequests.PaymentVerificationRequest;
import com.friendship.dto.response.BillingResponses.InvoiceDto;
import com.friendship.dto.response.BillingResponses.InvoiceListResponse;
import com.friendship.dto.response.BillingResponses.PaymentDto;
import com.friendship.dto.response.BillingResponses.PaymentListResponse;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.entity.Invoice;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

public interface BillingService {

    InvoiceListResponse listInvoices(String search, String paymentStatus, Integer page, Integer pageSize);

    CrmDetailResponse<InvoiceDto> getInvoice(Long id);

    Map<String, Object> getInvoicePrintMetadata(Long id);

    Map<String, Object> getPaymentDocumentMetadata(Long id, String action);

    CrmDetailResponse<InvoiceDto> createInvoice(InvoiceCreateRequest request, String ipAddress);

    CrmDetailResponse<InvoiceDto> updateInvoiceStatus(Long id, InvoiceStatusPatchRequest request, String ipAddress);

    CrmDetailResponse<PaymentDto> recordPayment(Long invoiceId, PaymentRecordRequest request, String ipAddress);

    CrmDetailResponse<PaymentDto> verifyPayment(Long paymentId, PaymentVerificationRequest request, String ipAddress);

    PaymentListResponse listPayments(String search, String status, Integer page, Integer pageSize);

    PaymentListResponse listPayments(
            String search,
            String status,
            LocalDate dateFrom,
            LocalDate dateTo,
            Integer page,
            Integer pageSize
    );

    BigDecimal recalculateInvoiceSettlement(Invoice invoice);

    void deleteInvoice(Long id, String ipAddress);
}
