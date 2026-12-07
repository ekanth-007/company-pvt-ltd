package com.friendship.controller;

import com.friendship.dto.request.PublicEnquiryRequest;
import com.friendship.dto.response.PublicEnquiryResponse;
import com.friendship.dto.response.SettingsResponses.WebsitePlanPricesDto;
import com.friendship.service.PublicWebsiteService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
@Tag(name = "Public Website", description = "Publicly accessible endpoints for the corporate website")
public class PublicWebsiteController {

    private final PublicWebsiteService publicWebsiteService;

    @GetMapping("/website-plans")
    @Operation(summary = "Get public custom website development plan prices")
    public ResponseEntity<WebsitePlanPricesDto> getWebsitePlanPrices() {
        return ResponseEntity.ok(publicWebsiteService.getWebsitePlanPrices());
    }

    @PostMapping("/enquiries")
    @Operation(summary = "Submit a public contact/consultation enquiry (rate-limited)")
    public ResponseEntity<PublicEnquiryResponse> submitEnquiry(
            @Valid @RequestBody PublicEnquiryRequest request,
            HttpServletRequest httpRequest
    ) {
        PublicEnquiryResponse response = publicWebsiteService.submitEnquiry(
                request,
                RequestUtils.resolveClientIp(httpRequest)
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
