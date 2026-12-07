package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ClientContactUpsertRequest;
import com.friendship.dto.request.ClientUpsertRequest;
import com.friendship.dto.response.ClientContactDto;
import com.friendship.dto.response.ClientDto;
import com.friendship.dto.response.ClientRelationshipSummaryDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.service.ClientManagementService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/clients")
@RequiredArgsConstructor
@Tag(name = "Client Management", description = "Client organizations, relationship summaries, and client contacts")
public class ClientController {

    private final ClientManagementService clientService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'clients:read')")
    @Operation(summary = "List client organizations with search, status, industry filter, and pagination")
    public ResponseEntity<PagedResponse<ClientDto>> listClients(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String industry,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir
    ) {
        return ResponseEntity.ok(clientService.listClients(search, status, industry, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:read')")
    @Operation(summary = "Get client organization detail with contacts, contracts, quotations, and relationship summary")
    public ResponseEntity<CrmDetailResponse<ClientDto>> getClient(@PathVariable Long id) {
        return ResponseEntity.ok(clientService.getClient(id));
    }

    @GetMapping("/{id}/relationship-summary")
    @PreAuthorize("hasAnyAuthority('*', 'clients:read')")
    @Operation(summary = "Get server-computed relationship and financial summary for a client organization")
    public ResponseEntity<ClientRelationshipSummaryDto> getRelationshipSummary(@PathVariable Long id) {
        return ResponseEntity.ok(clientService.getRelationshipSummary(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Create a new client organization")
    public ResponseEntity<CrmDetailResponse<ClientDto>> createClient(
            @Valid @RequestBody ClientUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(clientService.createClient(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Update a client organization")
    public ResponseEntity<CrmDetailResponse<ClientDto>> patchClient(
            @PathVariable Long id,
            @Valid @RequestBody ClientUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientService.updateClient(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Update a client organization")
    public ResponseEntity<CrmDetailResponse<ClientDto>> putClient(
            @PathVariable Long id,
            @Valid @RequestBody ClientUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientService.updateClient(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/{id}/contacts")
    @PreAuthorize("hasAnyAuthority('*', 'clients:read')")
    @Operation(summary = "List contacts belonging to a client organization")
    public ResponseEntity<PagedResponse<ClientContactDto>> listClientContacts(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "20") Integer pageSize
    ) {
        return ResponseEntity.ok(clientService.listClientContacts(id, page, pageSize));
    }

    @PostMapping("/{id}/contacts")
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Add a contact to a client organization")
    public ResponseEntity<CrmDetailResponse<ClientContactDto>> addClientContact(
            @PathVariable Long id,
            @Valid @RequestBody ClientContactUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(clientService.addClientContact(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}/contacts/{contactId}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Update a client contact")
    public ResponseEntity<CrmDetailResponse<ClientContactDto>> patchClientContact(
            @PathVariable Long id,
            @PathVariable Long contactId,
            @Valid @RequestBody ClientContactUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientService.updateClientContact(id, contactId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}/contacts/{contactId}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Update a client contact")
    public ResponseEntity<CrmDetailResponse<ClientContactDto>> putClientContact(
            @PathVariable Long id,
            @PathVariable Long contactId,
            @Valid @RequestBody ClientContactUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientService.updateClientContact(id, contactId, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete client organization")
    public ResponseEntity<MessageResponse> deleteClient(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        clientService.deleteClient(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Client deleted."));
    }
}
