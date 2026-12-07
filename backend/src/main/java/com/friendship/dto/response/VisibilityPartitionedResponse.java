package com.friendship.dto.response;

import java.util.List;
import java.util.Map;

public record VisibilityPartitionedResponse<T>(
        List<T> items,
        List<T> clientVisibleItems,
        List<T> internalOnlyItems,
        int page,
        int pageSize,
        long totalItems,
        int totalPages,
        Map<String, Object> filters,
        Map<String, Object> capabilities
) {
}
