package com.friendship.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "cms_settings")
public class CmsSetting {

    @Id
    private Long id = 1L;

    @Column(name = "site_title", nullable = false, length = 200)
    private String siteTitle;

    @Column(name = "meta_description", length = 500)
    private String metaDescription;

    @Column(name = "announcement_banner_enabled", nullable = false)
    private boolean announcementBannerEnabled = false;

    @Column(name = "announcement_banner_text", length = 500)
    private String announcementBannerText;

    @Column(name = "maintenance_mode", nullable = false)
    private boolean maintenanceMode = false;

    @Column(name = "basic_plan_price", nullable = false, length = 40)
    private String basicPlanPrice = "₹2,999";

    @Column(name = "standard_plan_price", nullable = false, length = 40)
    private String standardPlanPrice = "₹4,999";

    @Column(name = "premium_plan_price", nullable = false, length = 40)
    private String premiumPlanPrice = "₹12,999";

    @Column(name = "enterprise_plan_price", nullable = false, length = 40)
    private String enterprisePlanPrice = "₹24,999+";

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
