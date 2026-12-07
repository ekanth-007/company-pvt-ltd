package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.QuotationActionRequest;
import com.friendship.dto.request.QuotationSendRequest;
import com.friendship.dto.request.QuotationUpsertRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.QuotationDto;
import com.friendship.dto.response.QuotationDto.QuotationVersionDto;
import java.util.List;

public interface SalesQuotationService {

    PagedResponse<QuotationDto> listQuotations(
            String search,
            String status,
            Long clientId,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<QuotationDto> getQuotation(Long id);

    List<QuotationVersionDto> getVersions(Long id);

    CrmDetailResponse<QuotationDto> createQuotation(QuotationUpsertRequest request, String ipAddress);

    CrmDetailResponse<QuotationDto> updateQuotation(Long id, QuotationUpsertRequest request, String ipAddress);

    CrmDetailResponse<QuotationDto> submitForApproval(Long id, QuotationActionRequest request, String ipAddress);

    CrmDetailResponse<QuotationDto> approveQuotation(Long id, QuotationActionRequest request, String ipAddress);

    CrmDetailResponse<QuotationDto> rejectQuotation(Long id, QuotationActionRequest request, String ipAddress);

    CrmDetailResponse<QuotationDto> sendQuotation(Long id, QuotationSendRequest request, String ipAddress);

    void deleteQuotation(Long id, String ipAddress);
}
