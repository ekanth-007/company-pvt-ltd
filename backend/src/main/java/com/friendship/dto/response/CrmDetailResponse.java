package com.friendship.dto.response;

import java.util.Map;

public record CrmDetailResponse<T>(
        T item,
        Map<String, Object> capabilities
) {
}
