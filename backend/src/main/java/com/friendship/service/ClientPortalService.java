package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BillingRequests.ClientPaymentSubmissionRequest;
import com.friendship.dto.request.ClientRequests.ApprovalCreateRequest;
import com.friendship.dto.request.ClientRequests.ApprovalDecisionRequest;
import com.friendship.dto.request.ClientRequests.ClientProfileUpdateRequest;
import com.friendship.dto.request.CompanyWorkflowRequests.ProjectCompleteRequest;
import com.friendship.dto.response.ClientCommercialResponses.ClientApprovalDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientContractViewDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientInvoiceViewDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientPaymentRecordDto;
import com.friendship.dto.response.ClientCommercialResponses.ClientQuotationViewDto;
import com.friendship.dto.response.ClientPortalResponses.ClientDashboardResponse;
import com.friendship.dto.response.ClientPortalResponses.ClientProfileDto;
import com.friendship.dto.response.ClientPortalResponses.ClientProjectDetailResponse;
import com.friendship.dto.response.ClientPortalResponses.ClientProjectSummaryDto;
import com.friendship.dto.response.ClientPortalResponses.ClientDocumentViewDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.service.ClientManagementService.ContractDownload;
import com.friendship.service.ProjectDeliveryService.DocumentDownload;
import java.util.Map;

public interface ClientPortalService {

    ClientDashboardResponse getDashboard(Long organizationId, Long projectId);

    PagedResponse<ClientProjectSummaryDto> listProjects(
            Long organizationId,
            String search,
            String status,
            Integer page,
            Integer pageSize
    );

    ClientProjectDetailResponse getProject(Long id);

    PagedResponse<ClientDocumentViewDto> listDocuments(
            Long organizationId,
            Long projectId,
            String category,
            String search,
            Integer page,
            Integer pageSize
    );

    DocumentDownload downloadClientDocument(Long id);

    ClientProfileDto getProfile();

    ClientProfileDto updateProfile(ClientProfileUpdateRequest request, String ipAddress);

    PagedResponse<ClientQuotationViewDto> listQuotations(
            String search,
            String status,
            Integer page,
            Integer pageSize
    );

    PagedResponse<ClientContractViewDto> listContracts(
            String search,
            String status,
            Integer page,
            Integer pageSize
    );

    ContractDownload downloadClientContract(Long id);

    Map<String, Object> listInvoices(
            String search,
            String paymentStatus,
            Integer page,
            Integer pageSize
    );

    Map<String, Object> getClientInvoicePrintMetadata(Long id);

    Map<String, Object> getClientQuotationPrintMetadata(Long id);

    Map<String, Object> getClientContractPrintMetadata(Long id);

    CrmDetailResponse<ClientPaymentRecordDto> submitInvoicePayment(
            Long invoiceId,
            ClientPaymentSubmissionRequest request,
            String ipAddress
    );

    CrmDetailResponse<ClientPaymentRecordDto> submitDirectPayment(
            ClientPaymentSubmissionRequest request,
            String ipAddress
    );

    PagedResponse<ClientApprovalDto> listApprovalsForClient(
            String search,
            String status,
            Integer page,
            Integer pageSize
    );

    PagedResponse<ClientApprovalDto> listApprovalsForStaff(
            Long projectId,
            Long organizationId,
            String search,
            String status,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<ClientApprovalDto> createApprovalRequest(ApprovalCreateRequest request, String ipAddress);

    Map<String, Object> submitClientApprovalDecision(Long id, ApprovalDecisionRequest request, String ipAddress);

    ClientQuotationViewDto decideQuotation(Long id, String decision, String note, String ipAddress);
}
