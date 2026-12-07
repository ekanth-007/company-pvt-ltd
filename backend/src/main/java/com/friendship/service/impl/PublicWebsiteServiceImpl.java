package com.friendship.service.impl;

import com.friendship.dto.request.PublicEnquiryRequest;
import com.friendship.dto.response.PublicEnquiryResponse;
import com.friendship.dto.response.SettingsResponses.WebsitePlanPricesDto;
import com.friendship.entity.CmsSetting;
import com.friendship.entity.Enquiry;
import com.friendship.enums.EnquiryStatus;
import com.friendship.enums.PriorityLevel;
import com.friendship.mapper.BillingAndSettingsMapper;
import com.friendship.repository.CmsSettingRepository;
import com.friendship.repository.EnquiryRepository;
import com.friendship.service.AuditLogService;
import com.friendship.service.PublicWebsiteService;
import com.friendship.util.CodeGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PublicWebsiteServiceImpl implements PublicWebsiteService {

    private final EnquiryRepository enquiryRepository;
    private final CmsSettingRepository cmsSettingRepository;
    private final BillingAndSettingsMapper billingMapper;
    private final AuditLogService auditLogService;
    private final CrmLookupHelper helper;

    @Override
    @Transactional
    public PublicEnquiryResponse submitEnquiry(PublicEnquiryRequest request, String ipAddress) {
        long sequenceHint = enquiryRepository.count() + 1;

        Enquiry enquiry = new Enquiry();
        enquiry.setReferenceCode(CodeGenerator.nextPrefixedCode("ENQ", sequenceHint));
        enquiry.setName(request.name().trim());
        enquiry.setEmail(request.email().trim().toLowerCase());
        enquiry.setPhone(helper.trimToNull(request.phone()));
        enquiry.setCompany(helper.trimToNull(request.company()));
        enquiry.setServiceInterest(request.serviceInterest().trim());
        enquiry.setBudgetRange(helper.trimToNull(request.budgetRange()));
        enquiry.setTimeline(helper.trimToNull(request.timeline()));
        enquiry.setSource("Website Contact Form");
        enquiry.setPriority(PriorityLevel.MEDIUM);
        enquiry.setStatus(EnquiryStatus.NEW);
        enquiry.setMessage(request.message().trim());
        enquiry.setConsent(request.consent());

        Enquiry saved = enquiryRepository.save(enquiry);
        auditLogService.record(
                null,
                "PUBLIC_ENQUIRY_SUBMITTED",
                "ENQUIRY",
                String.valueOf(saved.getId()),
                null,
                ipAddress
        );

        return new PublicEnquiryResponse(
                saved.getId(),
                saved.getReferenceCode(),
                saved.getReferenceCode(),
                saved.getStatus().name(),
                saved.getCreatedAt(),
                "Your enquiry has been received. Our consulting team will review it shortly."
        );
    }

    @Override
    @Transactional(readOnly = true)
    public WebsitePlanPricesDto getWebsitePlanPrices() {
        CmsSetting setting = cmsSettingRepository.findById(1L).orElseGet(CmsSetting::new);
        return billingMapper.toWebsitePlanPricesDto(setting);
    }
}
