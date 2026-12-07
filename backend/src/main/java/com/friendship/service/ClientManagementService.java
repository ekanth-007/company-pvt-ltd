package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ClientContactUpsertRequest;
import com.friendship.dto.request.ClientUpsertRequest;
import com.friendship.dto.request.ContractUpsertRequest;
import com.friendship.dto.response.ClientContactDto;
import com.friendship.dto.response.ClientDto;
import com.friendship.dto.response.ClientRelationshipSummaryDto;
import com.friendship.dto.response.ContractDto;
import com.friendship.dto.response.CrmDetailResponse;
import org.springframework.core.io.Resource;

public interface ClientManagementService {

    PagedResponse<ClientDto> listClients(
            String search,
            String status,
            String industry,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    );

    CrmDetailResponse<ClientDto> getClient(Long id);

    ClientRelationshipSummaryDto getRelationshipSummary(Long id);

    CrmDetailResponse<ClientDto> createClient(ClientUpsertRequest request, String ipAddress);

    CrmDetailResponse<ClientDto> updateClient(Long id, ClientUpsertRequest request, String ipAddress);

    PagedResponse<ClientContactDto> listClientContacts(Long clientId, Integer page, Integer pageSize);

    CrmDetailResponse<ClientContactDto> addClientContact(Long clientId, ClientContactUpsertRequest request, String ipAddress);

    CrmDetailResponse<ClientContactDto> updateClientContact(
            Long clientId,
            Long contactId,
            ClientContactUpsertRequest request,
            String ipAddress
    );

    PagedResponse<ContractDto> listContracts(
            Long clientId,
            String status,
            String search,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<ContractDto> getContract(Long id);

    CrmDetailResponse<ContractDto> createContract(ContractUpsertRequest request, String ipAddress);

    CrmDetailResponse<ContractDto> updateContract(Long id, ContractUpsertRequest request, String ipAddress);

    ContractDownload loadContractDocument(Long id);

    void deleteClient(Long id, String ipAddress);

    void deleteContract(Long id, String ipAddress);

    record ContractDownload(Resource resource, String fileName, String mimeType) {
    }
}
