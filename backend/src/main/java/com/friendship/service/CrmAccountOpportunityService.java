package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ContactUpsertRequest;
import com.friendship.dto.request.OpportunityPatchRequest;
import com.friendship.dto.request.OpportunityUpsertRequest;
import com.friendship.dto.request.OrganizationUpsertRequest;
import com.friendship.dto.response.ContactDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.OpportunityDto;
import com.friendship.dto.response.OrganizationDto;

public interface CrmAccountOpportunityService {

    PagedResponse<OrganizationDto> listOrganizations(
            String search,
            String status,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<OrganizationDto> getOrganization(Long id);

    CrmDetailResponse<OrganizationDto> createOrganization(OrganizationUpsertRequest request, String ipAddress);

    CrmDetailResponse<OrganizationDto> updateOrganization(Long id, OrganizationUpsertRequest request, String ipAddress);

    PagedResponse<ContactDto> listContacts(
            String search,
            Long organizationId,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<ContactDto> getContact(Long id);

    CrmDetailResponse<ContactDto> createContact(ContactUpsertRequest request, String ipAddress);

    CrmDetailResponse<ContactDto> updateContact(Long id, ContactUpsertRequest request, String ipAddress);

    PagedResponse<OpportunityDto> listOpportunities(
            String search,
            String stage,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<OpportunityDto> getOpportunity(Long id);

    CrmDetailResponse<OpportunityDto> createOpportunity(OpportunityUpsertRequest request, String ipAddress);

    CrmDetailResponse<OpportunityDto> patchOpportunity(Long id, OpportunityPatchRequest request, String ipAddress);

    void deleteOrganization(Long id, String ipAddress);

    void deleteContact(Long id, String ipAddress);

    void deleteOpportunity(Long id, String ipAddress);
}
