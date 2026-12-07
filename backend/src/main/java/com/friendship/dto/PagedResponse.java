package com.friendship.dto;

import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;

public record PagedResponse<T>(
        List<T> items,
        int page,
        int pageSize,
        long totalItems,
        int totalPages,
        Map<String, Object> capabilities,
        Map<String, Object> summary,
        Map<String, Object> filters
) {
    public static <T> PagedResponse<T> of(Page<T> springPage, Map<String, Object> capabilities) {
        return new PagedResponse<>(
                springPage.getContent(),
                springPage.getNumber() + 1,
                springPage.getSize(),
                springPage.getTotalElements(),
                Math.max(springPage.getTotalPages(), 1),
                capabilities,
                null,
                null
        );
    }

    public static <T> PagedResponse<T> of(
            Page<T> springPage,
            Map<String, Object> capabilities,
            Map<String, Object> summary,
            Map<String, Object> filters
    ) {
        return new PagedResponse<>(
                springPage.getContent(),
                springPage.getNumber() + 1,
                springPage.getSize(),
                springPage.getTotalElements(),
                Math.max(springPage.getTotalPages(), 1),
                capabilities,
                summary,
                filters
        );
    }
}
