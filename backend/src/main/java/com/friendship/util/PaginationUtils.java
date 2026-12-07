package com.friendship.util;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

public final class PaginationUtils {

    private static final int DEFAULT_PAGE_SIZE = 10;
    private static final int MAX_PAGE_SIZE = 100;

    private PaginationUtils() {
    }

    public static Pageable toPageable(Integer page, Integer pageSize, String sortBy, String sortDir, String defaultSort) {
        int safePage = page != null && page >= 1 ? page - 1 : 0;
        int safeSize = pageSize != null && pageSize >= 1
                ? Math.min(pageSize, MAX_PAGE_SIZE)
                : DEFAULT_PAGE_SIZE;
        String sortField = (sortBy != null && !sortBy.isBlank()) ? sortBy.trim() : defaultSort;
        Sort.Direction direction = "asc".equalsIgnoreCase(sortDir) ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(safePage, safeSize, Sort.by(direction, sortField));
    }
}
