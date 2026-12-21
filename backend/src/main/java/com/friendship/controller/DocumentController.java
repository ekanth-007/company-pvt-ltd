package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.request.DocumentUpsertRequest;
import com.friendship.dto.request.DocumentUpsertRequest.VisibilityPatchRequest;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.DocumentDto;
import com.friendship.dto.response.VisibilityPartitionedResponse;
import com.friendship.enums.VisibilityScope;
import com.friendship.service.ProjectDeliveryService;
import com.friendship.service.ProjectDeliveryService.DocumentDownload;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
@Tag(name = "Documents & Deliverables", description = "Visibility-controlled deliverable metadata, uploads, and downloads")
public class DocumentController {

    private final ProjectDeliveryService projectService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'admin:access') and hasAnyAuthority('*', 'documents:read')")
    @Operation(summary = "List documents with optional project, category, visibility, and search filters")
    public ResponseEntity<VisibilityPartitionedResponse<DocumentDto>> listDocuments(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String visibilityScope,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(projectService.listDocuments(
                projectId, search, visibilityScope, category, page, pageSize));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Register document metadata record")
    public ResponseEntity<CrmDetailResponse<DocumentDto>> registerDocument(
            @Valid @RequestBody DocumentUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(projectService.registerDocumentMetadata(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Upload a document file and persist deliverable metadata")
    public ResponseEntity<CrmDetailResponse<DocumentDto>> uploadDocument(
            @RequestPart("file") MultipartFile file,
            @RequestParam Long projectId,
            @RequestParam(required = false) Long milestoneId,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String version,
            @RequestParam(required = false) VisibilityScope visibilityScope,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) String internalNotes,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(projectService.uploadDocument(
                file, projectId, milestoneId, title, category, version, visibilityScope,
                description, internalNotes, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}/visibility")
    @PreAuthorize("hasAnyAuthority('*', 'projects:write')")
    @Operation(summary = "Update document visibility scope (INTERNAL_ONLY vs CLIENT_VISIBLE)")
    public ResponseEntity<CrmDetailResponse<DocumentDto>> updateVisibility(
            @PathVariable Long id,
            @Valid @RequestBody VisibilityPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(projectService.updateDocumentVisibility(
                id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @GetMapping("/{id}/download")
    @PreAuthorize("hasAnyAuthority('*', 'documents:read', 'client.documents:read')")
    @Operation(summary = "Download stored document file with visibility and client authorization enforcement")
    public ResponseEntity<Resource> downloadDocument(@PathVariable Long id) {
        DocumentDownload download = projectService.loadDocumentDownload(id);
        MediaType contentType;
        try {
            contentType = MediaType.parseMediaType(download.mimeType());
        } catch (Exception ex) {
            contentType = MediaType.APPLICATION_OCTET_STREAM;
        }
        ContentDisposition disposition = ContentDisposition.attachment()
                .filename(download.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(contentType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(download.resource());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin delete document record")
    public ResponseEntity<MessageResponse> deleteDocument(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        projectService.deleteDocument(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Document deleted."));
    }
}
