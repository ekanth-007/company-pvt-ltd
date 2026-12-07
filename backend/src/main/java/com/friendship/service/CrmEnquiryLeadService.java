package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.CrmActivityCreateRequest;
import com.friendship.dto.request.EnquiryUpdateRequest;
import com.friendship.dto.request.LeadConvertRequest;
import com.friendship.dto.request.LeadCreateRequest;
import com.friendship.dto.request.LeadUpdateRequest;
import com.friendship.dto.response.CrmActivityDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.CrmOverviewResponse;
import com.friendship.dto.response.EnquiryConvertResponse;
import com.friendship.dto.response.EnquiryDto;
import com.friendship.dto.response.LeadConvertResponse;
import com.friendship.dto.response.LeadDto;

public interface CrmEnquiryLeadService {

    CrmOverviewResponse getOverview();

    PagedResponse<EnquiryDto> listEnquiries(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<EnquiryDto> getEnquiry(Long id);

    CrmDetailResponse<EnquiryDto> updateEnquiry(Long id, EnquiryUpdateRequest request, String ipAddress);

    EnquiryConvertResponse convertEnquiryToLead(Long id, String ipAddress);

    PagedResponse<LeadDto> listLeads(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<LeadDto> getLead(Long id);

    CrmDetailResponse<LeadDto> createLead(LeadCreateRequest request, String ipAddress);

    CrmDetailResponse<LeadDto> updateLead(Long id, LeadUpdateRequest request, String ipAddress);

    LeadConvertResponse convertLead(Long id, LeadConvertRequest request, String ipAddress);

    PagedResponse<CrmActivityDto> listActivities(
            String search,
            String type,
            String entityType,
            Long entityId,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<CrmActivityDto> createActivity(CrmActivityCreateRequest request, String ipAddress);

    void deleteEnquiry(Long id, String ipAddress);

    void deleteLead(Long id, String ipAddress);
}
