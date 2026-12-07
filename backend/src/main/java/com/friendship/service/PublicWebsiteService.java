package com.friendship.service;

import com.friendship.dto.request.PublicEnquiryRequest;
import com.friendship.dto.response.PublicEnquiryResponse;
import com.friendship.dto.response.SettingsResponses.WebsitePlanPricesDto;

public interface PublicWebsiteService {

    PublicEnquiryResponse submitEnquiry(PublicEnquiryRequest request, String ipAddress);

    WebsitePlanPricesDto getWebsitePlanPrices();
}
