package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ContactUpsertRequest;
import com.friendship.dto.request.CrmActivityCreateRequest;
import com.friendship.dto.request.EnquiryUpdateRequest;
import com.friendship.dto.request.LeadConvertRequest;
import com.friendship.dto.request.LeadCreateRequest;
import com.friendship.dto.request.LeadUpdateRequest;
import com.friendship.dto.request.OpportunityPatchRequest;
import com.friendship.dto.request.OpportunityUpsertRequest;
import com.friendship.dto.request.OrganizationUpsertRequest;
import com.friendship.dto.response.ContactDto;
import com.friendship.dto.response.CrmActivityDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.dto.response.CrmOverviewResponse;
import com.friendship.dto.response.EnquiryConvertResponse;
import com.friendship.dto.response.EnquiryDto;
import com.friendship.dto.response.LeadConvertResponse;
import com.friendship.dto.response.LeadDto;
import com.friendship.dto.response.OpportunityDto;
import com.friendship.dto.response.OrganizationDto;
import com.friendship.service.CrmAccountOpportunityService;
import com.friendship.service.CrmEnquiryLeadService;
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
@RequestMapping("/api/crm")
@RequiredArgsConstructor
@Tag(name = "CRM Core & Pipeline", description = "Enquiries, leads, contacts, organizations, opportunities, and CRM activities")
public class CrmController {

    private final CrmEnquiryLeadService enquiryLeadService;
    private final CrmAccountOpportunityService accountOpportunityService;

    @GetMapping("/overview")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read')")
    @Operation(summary = "Get server-sourced CRM counts and recent activities")
    public ResponseEntity<CrmOverviewResponse> getOverview() {
        return ResponseEntity.ok(enquiryLeadService.getOverview());
    }

    // -----------------------------------------------------------------------
    // Enquiries
    // -----------------------------------------------------------------------

    @GetMapping("/enquiries")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read', 'enquiries:read')")
    @Operation(summary = "List inbound enquiries with search, filters, and pagination")
    public ResponseEntity<PagedResponse<EnquiryDto>> listEnquiries(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(enquiryLeadService.listEnquiries(search, status, priority, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/enquiries/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read', 'enquiries:read')")
    @Operation(summary = "Get enquiry detail by ID")
    public ResponseEntity<CrmDetailResponse<EnquiryDto>> getEnquiry(@PathVariable Long id) {
        return ResponseEntity.ok(enquiryLeadService.getEnquiry(id));
    }

    @PatchMapping("/enquiries/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Update enquiry triage status, priority, owner, or notes")
    public ResponseEntity<CrmDetailResponse<EnquiryDto>> patchEnquiry(
            @PathVariable Long id,
            @Valid @RequestBody EnquiryUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(enquiryLeadService.updateEnquiry(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/enquiries/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Update enquiry triage status, priority, owner, or notes")
    public ResponseEntity<CrmDetailResponse<EnquiryDto>> putEnquiry(
            @PathVariable Long id,
            @Valid @RequestBody EnquiryUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(enquiryLeadService.updateEnquiry(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/enquiries/{id}/convert")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Convert an enquiry into a CRM lead")
    public ResponseEntity<EnquiryConvertResponse> convertEnquiry(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(enquiryLeadService.convertEnquiryToLead(id, RequestUtils.resolveClientIp(httpRequest)));
    }

    // -----------------------------------------------------------------------
    // Leads
    // -----------------------------------------------------------------------

    @GetMapping("/leads")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read')")
    @Operation(summary = "List CRM leads with search, filters, and pagination")
    public ResponseEntity<PagedResponse<LeadDto>> listLeads(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(enquiryLeadService.listLeads(search, status, priority, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/leads/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read')")
    @Operation(summary = "Get lead detail by ID")
    public ResponseEntity<CrmDetailResponse<LeadDto>> getLead(@PathVariable Long id) {
        return ResponseEntity.ok(enquiryLeadService.getLead(id));
    }

    @PostMapping("/leads")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Create a new CRM lead")
    public ResponseEntity<CrmDetailResponse<LeadDto>> createLead(
            @Valid @RequestBody LeadCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(enquiryLeadService.createLead(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/leads/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Qualify or update a CRM lead")
    public ResponseEntity<CrmDetailResponse<LeadDto>> patchLead(
            @PathVariable Long id,
            @Valid @RequestBody LeadUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(enquiryLeadService.updateLead(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/leads/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Qualify or update a CRM lead")
    public ResponseEntity<CrmDetailResponse<LeadDto>> putLead(
            @PathVariable Long id,
            @Valid @RequestBody LeadUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(enquiryLeadService.updateLead(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PostMapping("/leads/{id}/convert")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Convert a lead into Contact, Organization, and optional Opportunity")
    public ResponseEntity<LeadConvertResponse> convertLead(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) LeadConvertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(enquiryLeadService.convertLead(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    // -----------------------------------------------------------------------
    // Contacts
    // -----------------------------------------------------------------------

    @GetMapping("/contacts")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read')")
    @Operation(summary = "List CRM contacts with search, organization filter, and pagination")
    public ResponseEntity<PagedResponse<ContactDto>> listContacts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long organizationId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(accountOpportunityService.listContacts(search, organizationId, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/contacts/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read')")
    @Operation(summary = "Get contact detail by ID")
    public ResponseEntity<CrmDetailResponse<ContactDto>> getContact(@PathVariable Long id) {
        return ResponseEntity.ok(accountOpportunityService.getContact(id));
    }

    @PostMapping("/contacts")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Create a CRM contact")
    public ResponseEntity<CrmDetailResponse<ContactDto>> createContact(
            @Valid @RequestBody ContactUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(accountOpportunityService.createContact(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/contacts/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Update a CRM contact")
    public ResponseEntity<CrmDetailResponse<ContactDto>> patchContact(
            @PathVariable Long id,
            @Valid @RequestBody ContactUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(accountOpportunityService.updateContact(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/contacts/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Update a CRM contact")
    public ResponseEntity<CrmDetailResponse<ContactDto>> putContact(
            @PathVariable Long id,
            @Valid @RequestBody ContactUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(accountOpportunityService.updateContact(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    // -----------------------------------------------------------------------
    // Organizations
    // -----------------------------------------------------------------------

    @GetMapping("/organizations")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read', 'clients:read')")
    @Operation(summary = "List organizations with search, status filter, and pagination")
    public ResponseEntity<PagedResponse<OrganizationDto>> listOrganizations(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir
    ) {
        return ResponseEntity.ok(accountOpportunityService.listOrganizations(search, status, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/organizations/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read', 'clients:read')")
    @Operation(summary = "Get organization detail with related contacts and opportunities")
    public ResponseEntity<CrmDetailResponse<OrganizationDto>> getOrganization(@PathVariable Long id) {
        return ResponseEntity.ok(accountOpportunityService.getOrganization(id));
    }

    @PostMapping("/organizations")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write', 'clients:write')")
    @Operation(summary = "Create an organization")
    public ResponseEntity<CrmDetailResponse<OrganizationDto>> createOrganization(
            @Valid @RequestBody OrganizationUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(accountOpportunityService.createOrganization(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/organizations/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write', 'clients:write')")
    @Operation(summary = "Update an organization")
    public ResponseEntity<CrmDetailResponse<OrganizationDto>> patchOrganization(
            @PathVariable Long id,
            @Valid @RequestBody OrganizationUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(accountOpportunityService.updateOrganization(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/organizations/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write', 'clients:write')")
    @Operation(summary = "Update an organization")
    public ResponseEntity<CrmDetailResponse<OrganizationDto>> putOrganization(
            @PathVariable Long id,
            @Valid @RequestBody OrganizationUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(accountOpportunityService.updateOrganization(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    // -----------------------------------------------------------------------
    // Opportunities
    // -----------------------------------------------------------------------

    @GetMapping("/opportunities")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read', 'opportunities:read')")
    @Operation(summary = "List opportunities with search, stage filter, pagination, and server-computed currency totals")
    public ResponseEntity<PagedResponse<OpportunityDto>> listOpportunities(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String stage,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(accountOpportunityService.listOpportunities(search, stage, page, pageSize, sortBy, sortDir));
    }

    @GetMapping("/opportunities/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read', 'opportunities:read')")
    @Operation(summary = "Get opportunity detail with stage transition history")
    public ResponseEntity<CrmDetailResponse<OpportunityDto>> getOpportunity(@PathVariable Long id) {
        return ResponseEntity.ok(accountOpportunityService.getOpportunity(id));
    }

    @PostMapping("/opportunities")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Create an opportunity and initialize stage history")
    public ResponseEntity<CrmDetailResponse<OpportunityDto>> createOpportunity(
            @Valid @RequestBody OpportunityUpsertRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(accountOpportunityService.createOpportunity(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/opportunities/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Update opportunity fields or move pipeline stage with history tracking")
    public ResponseEntity<CrmDetailResponse<OpportunityDto>> patchOpportunity(
            @PathVariable Long id,
            @Valid @RequestBody OpportunityPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(accountOpportunityService.patchOpportunity(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/opportunities/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Update opportunity fields or move pipeline stage with history tracking")
    public ResponseEntity<CrmDetailResponse<OpportunityDto>> putOpportunity(
            @PathVariable Long id,
            @Valid @RequestBody OpportunityPatchRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(accountOpportunityService.patchOpportunity(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    // -----------------------------------------------------------------------
    // Activities
    // -----------------------------------------------------------------------

    @GetMapping("/activities")
    @PreAuthorize("hasAnyAuthority('*', 'crm:read')")
    @Operation(summary = "List CRM activities filtered by type, entity, or search query")
    public ResponseEntity<PagedResponse<CrmActivityDto>> listActivities(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) Long entityId,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(enquiryLeadService.listActivities(search, type, entityType, entityId, page, pageSize));
    }

    @PostMapping("/activities")
    @PreAuthorize("hasAnyAuthority('*', 'crm:write')")
    @Operation(summary = "Log a new CRM activity linked to an optional CRM entity")
    public ResponseEntity<CrmDetailResponse<CrmActivityDto>> createActivity(
            @Valid @RequestBody CrmActivityCreateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(enquiryLeadService.createActivity(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/enquiries/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete enquiry")
    public ResponseEntity<MessageResponse> deleteEnquiry(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        enquiryLeadService.deleteEnquiry(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Enquiry deleted."));
    }

    @DeleteMapping("/leads/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete lead")
    public ResponseEntity<MessageResponse> deleteLead(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        enquiryLeadService.deleteLead(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Lead deleted."));
    }

    @DeleteMapping("/organizations/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete CRM organization")
    public ResponseEntity<MessageResponse> deleteOrganization(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        accountOpportunityService.deleteOrganization(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Organization deleted."));
    }

    @DeleteMapping("/contacts/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete CRM contact")
    public ResponseEntity<MessageResponse> deleteContact(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        accountOpportunityService.deleteContact(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Contact deleted."));
    }

    @DeleteMapping("/opportunities/{id}")
    @PreAuthorize("hasAuthority('*')")
    @Operation(summary = "Super Admin soft-delete opportunity")
    public ResponseEntity<MessageResponse> deleteOpportunity(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        accountOpportunityService.deleteOpportunity(id, RequestUtils.resolveClientIp(httpRequest));
        return ResponseEntity.ok(new MessageResponse("Opportunity deleted."));
    }
}
