package com.friendship.dto.response;

import java.util.List;
import java.util.Map;

public record CrmOverviewResponse(
        Map<String, Long> counts,
        List<CrmActivityDto> recentActivities
) {
}
