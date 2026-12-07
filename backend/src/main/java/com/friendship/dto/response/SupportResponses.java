package com.friendship.dto.response;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class SupportResponses {

    private SupportResponses() {
    }

    public record ClientSupportMessageDto(
            Long id,
            String senderName,
            String senderRole,
            String message,
            Instant createdAt,
            String visibility
    ) {
    }

    public record ClientSupportTicketDto(
            Long id,
            String ticketNumber,
            String subject,
            String category,
            Long projectId,
            String projectName,
            String status,
            String priority,
            String description,
            Instant createdAt,
            Instant updatedAt,
            List<ClientSupportMessageDto> messages,
            Map<String, Boolean> capabilities
    ) {
    }

    public record StaffMessageEntryDto(
            Long id,
            String authorName,
            String authorRole,
            String messageType,
            String visibility,
            String body,
            String message,
            String note,
            Instant createdAt
    ) {
    }

    public record StaffAssigneeOptionDto(
            Long id,
            String name,
            String role
    ) {
    }

    public record AdminSupportTicketDto(
            Long id,
            String ticketNumber,
            String subject,
            String description,
            String category,
            Long organizationId,
            String clientName,
            String contactName,
            String contactEmail,
            Long projectId,
            String projectName,
            String status,
            String priority,
            Long assigneeId,
            String assigneeName,
            String assigneeRole,
            Instant createdAt,
            Instant updatedAt,
            List<StaffMessageEntryDto> clientMessages,
            List<StaffMessageEntryDto> internalNotes,
            int clientMessageCount,
            int internalNoteCount,
            List<StaffAssigneeOptionDto> availableAssignees,
            Map<String, Boolean> capabilities
    ) {
    }

    public record SupportQueueSummaryDto(
            long totalTickets,
            long openCount,
            long urgentCount,
            long unassignedCount
    ) {
    }

    public record SupportQueueListResponse(
            List<AdminSupportTicketDto> items,
            SupportQueueSummaryDto summary,
            List<StaffAssigneeOptionDto> staffDirectory,
            int page,
            int pageSize,
            long totalItems,
            int totalPages
    ) {
    }
}
