package com.friendship.service;

import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.SupportRequests.ClientTicketCreateRequest;
import com.friendship.dto.request.SupportRequests.ClientTicketReplyRequest;
import com.friendship.dto.request.SupportRequests.StaffTicketMessageRequest;
import com.friendship.dto.request.SupportRequests.SupportTicketAssignRequest;
import com.friendship.dto.request.SupportRequests.SupportTicketMetaPatchRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.SupportResponses.ClientSupportTicketDto;
import com.friendship.dto.response.SupportResponses.SupportQueueListResponse;
import java.util.Map;

public interface SupportDeskService {

    PagedResponse<ClientSupportTicketDto> listClientTickets(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize
    );

    CrmDetailResponse<ClientSupportTicketDto> getClientTicket(Long id);

    CrmDetailResponse<ClientSupportTicketDto> createClientTicket(ClientTicketCreateRequest request, String ipAddress);

    Map<String, Object> replyClientTicket(Long id, ClientTicketReplyRequest request, String ipAddress);

    SupportQueueListResponse listStaffTickets(
            String search,
            String status,
            String priority,
            Integer page,
            Integer pageSize
    );

    Map<String, Object> getStaffTicket(Long id);

    Map<String, Object> postStaffMessage(Long id, StaffTicketMessageRequest request, String ipAddress);

    Map<String, Object> updateTicketMeta(Long id, SupportTicketMetaPatchRequest request, String ipAddress);

    Map<String, Object> assignTicket(Long id, SupportTicketAssignRequest request, String ipAddress);

    void deleteTicket(Long id, String ipAddress);
}
