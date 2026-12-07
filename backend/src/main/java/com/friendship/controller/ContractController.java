package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ContractUpsertRequest;
import com.friendship.dto.response.ContractDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.service.ClientManagementService;
import com.friendship.service.ClientManagementService.ContractDownload;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
@RequestMapping("/api/contracts")
@RequiredArgsConstructor
@Tag(name = "Contracts", description = "Client contracts, metadata, server-computed remaining balances, and document downloads")
public class ContractController {

    private final ClientManagementService clientService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'clients:read')")
    @Operation(summary = "List contracts optionally filtered by clientId, status, or search query")
    public ResponseEntity<PagedResponse<ContractDto>> listContracts(
            @RequestParam(required = false) Long clientId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(clientService.listContracts(clientId, status, search, page, pageSize));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:read')")
    @Operation(summary = "Get contract metadata and capabilities")
    public ResponseEntity<CrmDetailResponse<ContractDto>> getContract(@PathVariable Long id) {
        return ResponseEntity.ok(clientService.getContract(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Create a new client contract")
    public ResponseEntity<CrmDetailResponse<ContractDto>> createContract(
            @Valid @RequestBody ContractUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(clientService.createContract(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Update a client contract")
    public ResponseEntity<CrmDetailResponse<ContractDto>> patchContract(
            @PathVariable Long id,
            @Valid @RequestBody ContractUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientService.updateContract(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'clients:write')")
    @Operation(summary = "Update a client contract")
    public ResponseEntity<CrmDetailResponse<ContractDto>> putContract(
            @PathVariable Long id,
            @Valid @RequestBody ContractUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(clientService.updateContract(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/{id}/download")
    @PreAuthorize("hasAnyAuthority('*', 'clients:read')")
    @Operation(summary = "Download an attached contract document")
    public ResponseEntity<Resource> downloadContractDocument(@PathVariable Long id) {
        ContractDownload download = clientService.loadContractDocument(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.mimeType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + download.fileName().replace("\"", "") + "\"")
                .body(download.resource());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin delete contract record")
    public ResponseEntity<MessageResponse> deleteContract(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        clientService.deleteContract(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Contract deleted."));
    }
}
