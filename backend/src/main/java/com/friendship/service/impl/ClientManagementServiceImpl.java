package com.friendship.service.impl;

import com.friendship.config.AppProperties;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.ClientContactUpsertRequest;
import com.friendship.dto.request.ClientUpsertRequest;
import com.friendship.dto.request.ContractUpsertRequest;
import com.friendship.dto.response.ClientContactDto;
import com.friendship.dto.response.ClientDto;
import com.friendship.dto.response.ClientRelationshipSummaryDto;
import com.friendship.dto.response.ContractDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.entity.ClientContact;
import com.friendship.entity.Contract;
import com.friendship.entity.Invoice;
import com.friendship.entity.Organization;
import com.friendship.entity.Payment;
import com.friendship.entity.Project;
import com.friendship.entity.Quotation;
import com.friendship.entity.User;
import com.friendship.enums.ContractStatus;
import com.friendship.enums.OrganizationStatus;
import com.friendship.enums.PaymentStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.mapper.SalesMapper;
import com.friendship.repository.ClientContactRepository;
import com.friendship.repository.ContractRepository;
import com.friendship.repository.InvoiceRepository;
import com.friendship.repository.OrganizationRepository;
import com.friendship.repository.PaymentRepository;
import com.friendship.repository.ProjectRepository;
import com.friendship.repository.QuotationRepository;
import com.friendship.repository.UserRepository;
import com.friendship.service.impl.ProjectPaymentSummaryHelper.ProjectPaymentSummary;
import com.friendship.security.SecurityUtils;
import com.friendship.service.ClientManagementService;
import com.friendship.util.CodeGenerator;
import com.friendship.util.FileUploadSecurity;
import com.friendship.util.PaginationUtils;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.PathResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ClientManagementServiceImpl implements ClientManagementService {

    private static final Set<String> CLIENT_SORT_FIELDS = Set.of("name", "industry", "status", "createdAt", "updatedAt");

    private final OrganizationRepository organizationRepository;
    private final ClientContactRepository clientContactRepository;
    private final ContractRepository contractRepository;
    private final ProjectRepository projectRepository;
    private final QuotationRepository quotationRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final SalesMapper salesMapper;
    private final ProjectPaymentSummaryHelper projectPaymentSummaryHelper;
    private final CrmLookupHelper helper;
    private final AppProperties appProperties;
    private final OrganizationDeletionSupport organizationDeletionSupport;

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientDto> listClients(
            String search,
            String status,
            String industry,
            Integer page,
            Integer pageSize,
            String sortBy,
            String sortDir
    ) {
        Pageable pageable = helper.safePageable(page, pageSize, sortBy, sortDir != null ? sortDir : "asc", "name", CLIENT_SORT_FIELDS);
        Specification<Organization> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isNull(root.get("deletedAt")));

            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), OrganizationStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String trimmedIndustry = helper.trimToNull(industry);
            if (trimmedIndustry != null && !"ALL".equalsIgnoreCase(trimmedIndustry)) {
                predicates.add(cb.equal(cb.lower(root.get("industry")), trimmedIndustry.toLowerCase()));
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("industry")), pattern),
                        cb.like(cb.lower(root.get("location")), pattern),
                        cb.like(cb.lower(root.get("billingEmail")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<ClientDto> result = organizationRepository.findAll(spec, pageable)
                .map(org -> buildFullClientDto(org));

        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return PagedResponse.of(
                result,
                Map.of("canCreate", writable, "canUpdate", writable, "canAddContact", writable),
                null,
                Map.of("industries", organizationRepository.findDistinctIndustries())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<ClientDto> getClient(Long id) {
        Organization org = findActiveOrganization(id);
        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return new CrmDetailResponse<>(
                buildFullClientDto(org),
                Map.of("canCreate", writable, "canUpdate", writable, "canAddContact", writable)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public ClientRelationshipSummaryDto getRelationshipSummary(Long id) {
        findActiveOrganization(id);
        ClientFinancialContext ctx = loadClientFinancialContext(id);
        return salesMapper.buildRelationshipSummary(
                ctx.contacts(),
                ctx.contracts(),
                ctx.quotations(),
                ctx.projects(),
                ctx.projectSummaries(),
                ctx.invoices(),
                ctx.payments()
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientDto> createClient(ClientUpsertRequest request, String ipAddress) {
        Organization org = new Organization();
        applyClientFields(org, request);
        Organization saved = organizationRepository.save(org);
        helper.audit("CLIENT_CREATED", "ORGANIZATION", saved.getId(), ipAddress);

        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return new CrmDetailResponse<>(
                buildFullClientDto(saved),
                Map.of("canCreate", writable, "canUpdate", writable, "canAddContact", writable)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientDto> updateClient(Long id, ClientUpsertRequest request, String ipAddress) {
        Organization org = findActiveOrganization(id);
        applyClientFields(org, request);
        Organization saved = organizationRepository.save(org);
        helper.audit("CLIENT_UPDATED", "ORGANIZATION", saved.getId(), ipAddress);

        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return new CrmDetailResponse<>(
                buildFullClientDto(saved),
                Map.of("canCreate", writable, "canUpdate", writable, "canAddContact", writable)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ClientContactDto> listClientContacts(Long clientId, Integer page, Integer pageSize) {
        findActiveOrganization(clientId);
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");
        Page<ClientContactDto> result = clientContactRepository
                .findByOrganizationIdOrderByPrimaryDescCreatedAtDesc(clientId, pageable)
                .map(salesMapper::toClientContactDto);
        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return PagedResponse.of(result, Map.of("canAddContact", writable, "canUpdate", writable));
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientContactDto> addClientContact(
            Long clientId,
            ClientContactUpsertRequest request,
            String ipAddress
    ) {
        Organization org = findActiveOrganization(clientId);
        if (Boolean.TRUE.equals(request.isPrimary())) {
            clientContactRepository.clearPrimaryForOrganization(clientId);
        }

        ClientContact contact = new ClientContact();
        contact.setOrganization(org);
        applyContactFields(contact, request);

        ClientContact saved = clientContactRepository.save(contact);
        helper.audit("CLIENT_CONTACT_CREATED", "CLIENT_CONTACT", saved.getId(), ipAddress);
        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return new CrmDetailResponse<>(
                salesMapper.toClientContactDto(saved),
                Map.of("canAddContact", writable, "canUpdate", writable)
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<ClientContactDto> updateClientContact(
            Long clientId,
            Long contactId,
            ClientContactUpsertRequest request,
            String ipAddress
    ) {
        findActiveOrganization(clientId);
        ClientContact contact = clientContactRepository.findByIdAndOrganizationId(contactId, clientId)
                .orElseThrow(() -> new ResourceNotFoundException("Client contact not found."));

        if (Boolean.TRUE.equals(request.isPrimary())) {
            clientContactRepository.clearPrimaryForOrganization(clientId);
        }
        applyContactFields(contact, request);
        ClientContact saved = clientContactRepository.save(contact);
        helper.audit("CLIENT_CONTACT_UPDATED", "CLIENT_CONTACT", saved.getId(), ipAddress);
        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return new CrmDetailResponse<>(
                salesMapper.toClientContactDto(saved),
                Map.of("canAddContact", writable, "canUpdate", writable)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<ContractDto> listContracts(
            Long clientId,
            String status,
            String search,
            Integer page,
            Integer pageSize
    ) {
        Pageable pageable = PaginationUtils.toPageable(page, pageSize, "createdAt", "desc", "createdAt");
        Specification<Contract> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (clientId != null) {
                predicates.add(cb.equal(root.get("organization").get("id"), clientId));
            }
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                try {
                    predicates.add(cb.equal(root.get("status"), ContractStatus.valueOf(status.trim().toUpperCase())));
                } catch (IllegalArgumentException ignored) {
                    predicates.add(cb.disjunction());
                }
            }
            String needle = helper.trimToNull(search);
            if (needle != null) {
                String pattern = "%" + needle.toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("contractNumber")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("contractType")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };

        Page<ContractDto> result = contractRepository.findAll(spec, pageable)
                .map(c -> salesMapper.toContractDto(c, true));
        boolean writable = SecurityUtils.hasAuthority("clients:write");
        return PagedResponse.of(result, Map.of("canCreate", writable, "canUpdate", writable));
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<ContractDto> getContract(Long id) {
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract not found."));
        return new CrmDetailResponse<>(
                salesMapper.toContractDto(contract, true),
                Map.of(
                        "canPreview", contract.getFileName() != null || contract.getClientVisibleSummary() != null,
                        "canDownload", contract.getStorageKey() != null && !contract.getStorageKey().isBlank()
                )
        );
    }

    @Override
    @Transactional
    public CrmDetailResponse<ContractDto> createContract(ContractUpsertRequest request, String ipAddress) {
        Long orgId = request.clientId() != null ? request.clientId() : request.organizationId();
        if (orgId == null) {
            throw new BusinessRuleException("CLIENT_REQUIRED", "clientId or organizationId is required.");
        }
        Organization org = findActiveOrganization(orgId);

        Contract contract = new Contract();
        contract.setContractNumber(CodeGenerator.nextPrefixedCode("CTR", contractRepository.count() + 1));
        contract.setOrganization(org);
        applyContractFields(contract, request);

        Contract saved = contractRepository.save(contract);
        helper.audit("CONTRACT_CREATED", "CONTRACT", saved.getId(), ipAddress);
        return getContract(saved.getId());
    }

    @Override
    @Transactional
    public CrmDetailResponse<ContractDto> updateContract(Long id, ContractUpsertRequest request, String ipAddress) {
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract not found."));
        Long orgId = request.clientId() != null ? request.clientId() : request.organizationId();
        if (orgId != null && !orgId.equals(contract.getOrganization().getId())) {
            contract.setOrganization(findActiveOrganization(orgId));
        }
        applyContractFields(contract, request);
        Contract saved = contractRepository.save(contract);
        helper.audit("CONTRACT_UPDATED", "CONTRACT", saved.getId(), ipAddress);
        return getContract(saved.getId());
    }

    @Override
    @Transactional(readOnly = true)
    public ContractDownload loadContractDocument(Long id) {
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract not found."));
        String storageKey = helper.trimToNull(contract.getStorageKey());
        if (storageKey == null) {
            throw new ResourceNotFoundException("No downloadable document is attached to this contract.");
        }

        Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
        Path resolved = baseDir.resolve(storageKey).normalize();
        if (!resolved.startsWith(baseDir) || !Files.exists(resolved) || !Files.isRegularFile(resolved)) {
            throw new ResourceNotFoundException("Contract document file is unavailable.");
        }

        String fileName = helper.firstNonBlank(contract.getFileName(), contract.getContractNumber() + ".pdf");
        String mimeType = FileUploadSecurity.sanitizeDownloadMimeType(contract.getMimeType(), fileName);
        return new ContractDownload(new PathResource(resolved), fileName, mimeType);
    }

    @Override
    @Transactional
    public void deleteClient(Long id, String ipAddress) {
        Organization org = findActiveOrganization(id);
        organizationDeletionSupport.deleteOrganizationPermanently(org);
        helper.audit("CLIENT_DELETED", "ORGANIZATION", id, ipAddress);
    }

    @Override
    @Transactional
    public void deleteContract(Long id, String ipAddress) {
        Contract contract = contractRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Contract not found."));
        String storageKey = helper.trimToNull(contract.getStorageKey());
        if (storageKey != null) {
            Path baseDir = Path.of(appProperties.getStorage().getDocumentsDir()).toAbsolutePath().normalize();
            Path resolved = baseDir.resolve(storageKey).normalize();
            if (resolved.startsWith(baseDir)) {
                try {
                    Files.deleteIfExists(resolved);
                } catch (Exception ignored) {
                    // Metadata deletion proceeds even if physical file is already gone
                }
            }
        }
        contractRepository.delete(contract);
        helper.audit("CONTRACT_DELETED", "CONTRACT", id, ipAddress);
    }

    private Organization findActiveOrganization(Long id) {
        return organizationRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Client organization not found."));
    }

    private ClientDto buildFullClientDto(Organization org) {
        ClientFinancialContext ctx = loadClientFinancialContext(org.getId());
        return salesMapper.toClientDto(
                org,
                ctx.contacts(),
                ctx.contracts(),
                ctx.quotations(),
                ctx.projects(),
                ctx.projectSummaries(),
                ctx.invoices(),
                ctx.payments()
        );
    }

    private ClientFinancialContext loadClientFinancialContext(Long orgId) {
        List<ClientContact> contacts = clientContactRepository.findByOrganizationIdOrderByPrimaryDescCreatedAtDesc(orgId);
        List<Contract> contracts = contractRepository.findByOrganizationIdOrderByCreatedAtDesc(orgId);
        List<Quotation> quotations = quotationRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(orgId);
        List<Project> projects = projectRepository.findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(orgId);
        Map<Long, ProjectPaymentSummary> projectSummaries = projectPaymentSummaryHelper.summarizeByProjects(projects);
        List<Invoice> invoices = invoiceRepository.findByOrganizationIdOrderByIssueDateDescIdDesc(orgId);
        List<Payment> payments = paymentRepository.findByOrganizationIdOrderByPaidAtAscIdAsc(orgId);
        return new ClientFinancialContext(contacts, contracts, quotations, projects, projectSummaries, invoices, payments);
    }

    private record ClientFinancialContext(
            List<ClientContact> contacts,
            List<Contract> contracts,
            List<Quotation> quotations,
            List<Project> projects,
            Map<Long, ProjectPaymentSummary> projectSummaries,
            List<Invoice> invoices,
            List<Payment> payments
    ) {
    }

    private void applyClientFields(Organization org, ClientUpsertRequest request) {
        org.setName(request.name().trim());
        org.setIndustry(request.industry().trim());
        org.setStatus(request.status() != null
                ? request.status()
                : (org.getStatus() != null ? org.getStatus() : OrganizationStatus.ACTIVE));
        org.setWebsite(helper.trimToNull(request.website()));
        org.setLocation(helper.trimToNull(request.location()));
        if (request.accountOwnerId() != null || request.accountOwner() != null) {
            org.setAccountOwner(helper.resolveOwner(request.accountOwnerId(), request.accountOwner(), false));
        } else if (org.getAccountOwner() == null) {
            org.setAccountOwner(helper.getCurrentActorOrNull());
        }
        org.setBillingEmail(helper.trimToNull(request.billingEmail() != null ? request.billingEmail().toLowerCase() : null));
        org.setTaxId(helper.trimToNull(request.taxId()));
        org.setNotes(helper.trimToNull(request.notes()));
    }

    private void applyContactFields(ClientContact contact, ClientContactUpsertRequest request) {
        contact.setFullName(request.fullName().trim());
        contact.setEmail(request.email().trim().toLowerCase());
        contact.setPhone(helper.trimToNull(request.phone()));
        contact.setJobTitle(helper.trimToNull(request.jobTitle()));
        contact.setDepartment(helper.trimToNull(request.department()));
        contact.setPrimary(Boolean.TRUE.equals(request.isPrimary()));
        contact.setNotes(helper.trimToNull(request.notes()));
        if (request.userId() != null) {
            User linked = userRepository.findByIdAndDeletedAtIsNull(request.userId())
                    .orElseThrow(() -> new ResourceNotFoundException("Linked user account not found."));
            contact.setUser(linked);
        }
    }

    private void applyContractFields(Contract contract, ContractUpsertRequest request) {
        contract.setTitle(request.title().trim());
        contract.setContractType(request.contractType().trim());
        contract.setStatus(request.status() != null
                ? request.status()
                : (contract.getStatus() != null ? contract.getStatus() : ContractStatus.DRAFT));
        contract.setCurrency(request.currency() != null && !request.currency().isBlank()
                ? request.currency().trim().toUpperCase()
                : "INR");

        BigDecimal value = (request.contractValue() != null ? request.contractValue() : BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal billed = (request.billedAmount() != null ? request.billedAmount() : BigDecimal.ZERO)
                .setScale(2, RoundingMode.HALF_UP);
        if (billed.compareTo(value) > 0) {
            throw new BusinessRuleException("INVALID_CONTRACT_AMOUNTS", "Billed amount cannot exceed contract value.");
        }
        BigDecimal remaining = value.subtract(billed).setScale(2, RoundingMode.HALF_UP);

        contract.setContractValue(value);
        contract.setBilledAmount(billed);
        contract.setRemainingAmount(remaining);
        contract.setPaymentStatus(request.paymentStatus() != null
                ? request.paymentStatus()
                : deriveContractPaymentStatus(value, billed, remaining));

        contract.setStartDate(request.startDate());
        contract.setEndDate(request.endDate());
        contract.setRenewalPolicy(helper.trimToNull(request.renewalPolicy()));
        contract.setClientVisibleSummary(helper.trimToNull(request.clientVisibleSummary()));
        contract.setInternalNotes(helper.trimToNull(request.internalNotes()));
        contract.setFileName(helper.trimToNull(request.fileName()));
        contract.setStorageKey(helper.trimToNull(request.storageKey()));
        contract.setMimeType(helper.trimToNull(request.mimeType()));
        contract.setFileSizeBytes(request.fileSizeBytes());
    }

    private PaymentStatus deriveContractPaymentStatus(BigDecimal value, BigDecimal billed, BigDecimal remaining) {
        if (value.compareTo(BigDecimal.ZERO) == 0) {
            return PaymentStatus.DRAFT;
        }
        if (remaining.compareTo(BigDecimal.ZERO) == 0) {
            return PaymentStatus.PAID;
        }
        if (billed.compareTo(BigDecimal.ZERO) > 0) {
            return PaymentStatus.PARTIALLY_PAID;
        }
        return PaymentStatus.UNPAID;
    }
}
