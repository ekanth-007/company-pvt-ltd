package com.friendship.service.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BlogPostRequest;
import com.friendship.dto.request.BlogPostRequest.BlogSectionRequest;
import com.friendship.dto.request.BlogPostRequest.BlogStatusUpdateRequest;
import com.friendship.dto.response.BlogPostDto;
import com.friendship.dto.response.BlogPostDto.BlogSectionDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.entity.BlogPost;
import com.friendship.entity.User;
import com.friendship.enums.BlogPostStatus;
import com.friendship.exception.BusinessRuleException;
import com.friendship.exception.ResourceNotFoundException;
import com.friendship.repository.BlogPostRepository;
import com.friendship.repository.UserRepository;
import com.friendship.security.SecurityUtils;
import com.friendship.service.AuditLogService;
import com.friendship.service.BlogPostService;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BlogPostServiceImpl implements BlogPostService {

    private static final List<String> DEFAULT_CATEGORIES = List.of(
            "Architecture",
            "Product Delivery",
            "Engineering Quality",
            "Cloud & Security"
    );
    private static final DateTimeFormatter LABEL_DATE_FORMAT =
            DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH).withZone(ZoneId.systemDefault());

    private final BlogPostRepository blogPostRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;
    private final CrmLookupHelper helper;

    @Override
    @Transactional(readOnly = true)
    public Map<String, Object> listPublicBlogs(String category, String search) {
        List<BlogPost> publishedPosts = blogPostRepository
                .findByStatusOrderByPublishedAtDescCreatedAtDesc(BlogPostStatus.PUBLISHED);

        Set<String> categories = new LinkedHashSet<>();
        categories.add("All");
        categories.addAll(DEFAULT_CATEGORIES);
        for (BlogPost post : publishedPosts) {
            if (post.getCategory() != null && !post.getCategory().isBlank()) {
                categories.add(post.getCategory().trim());
            }
        }

        String categoryFilter = normalizeFilterValue(category);
        String searchFilter = normalizeFilterValue(search);
        String searchLower = searchFilter == null ? null : searchFilter.toLowerCase(Locale.ROOT);

        List<BlogPostDto> items = publishedPosts.stream()
                .filter(post -> categoryFilter == null
                        || "ALL".equalsIgnoreCase(categoryFilter)
                        || (post.getCategory() != null && post.getCategory().equalsIgnoreCase(categoryFilter)))
                .filter(post -> matchesSearch(post, searchLower))
                .map(this::toDto)
                .toList();

        return Map.of(
                "items", items,
                "categories", List.copyOf(categories),
                "total", items.size()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public BlogPostDto getPublicBlogBySlug(String slug) {
        String normalizedSlug = helper.trimToNull(slug);
        if (normalizedSlug == null) {
            throw new ResourceNotFoundException("Blog article not found.");
        }
        BlogPost post = blogPostRepository.findBySlugIgnoreCaseAndStatus(normalizedSlug, BlogPostStatus.PUBLISHED)
                .orElseThrow(() -> new ResourceNotFoundException("Blog article not found."));
        return toDto(post);
    }

    @Override
    @Transactional(readOnly = true)
    public PagedResponse<BlogPostDto> listAdminBlogs(
            String search,
            String status,
            String category,
            Integer page,
            Integer pageSize
    ) {
        int safePage = page == null || page < 1 ? 1 : page;
        int safePageSize = pageSize == null || pageSize < 1 ? 10 : Math.min(pageSize, 100);
        Pageable pageable = PageRequest.of(
                safePage - 1,
                safePageSize,
                Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by(Sort.Direction.DESC, "id"))
        );

        BlogPostStatus statusEnum = parseStatusFilter(status);
        String categoryFilter = normalizeCategoryFilter(category);
        String searchFilter = normalizeFilterValue(search);

        Page<BlogPost> resultPage = blogPostRepository.searchAdminBlogs(
                statusEnum,
                categoryFilter,
                searchFilter,
                pageable
        );

        long publishedCount = blogPostRepository.countByStatus(BlogPostStatus.PUBLISHED);
        long draftCount = blogPostRepository.countByStatus(BlogPostStatus.DRAFT);
        long archivedCount = blogPostRepository.countByStatus(BlogPostStatus.ARCHIVED);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("total", publishedCount + draftCount + archivedCount);
        summary.put("published", publishedCount);
        summary.put("draft", draftCount);
        summary.put("archived", archivedCount);

        Map<String, Object> filters = new LinkedHashMap<>();
        filters.put("status", statusEnum == null ? "ALL" : statusEnum.name());
        filters.put("category", categoryFilter == null ? "ALL" : categoryFilter);
        filters.put("search", searchFilter == null ? "" : searchFilter);

        return PagedResponse.of(
                resultPage.map(this::toDto),
                adminCapabilities(),
                summary,
                filters
        );
    }

    @Override
    @Transactional(readOnly = true)
    public CrmDetailResponse<BlogPostDto> getAdminBlog(Long id) {
        BlogPost post = blogPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blog article not found."));
        return new CrmDetailResponse<>(toDto(post), adminCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<BlogPostDto> createBlogPost(BlogPostRequest request, String ipAddress) {
        User actor = resolveCurrentUser();
        BlogPost post = new BlogPost();
        applyRequest(post, request, true);
        post.setCreatedBy(actor);

        BlogPost saved = blogPostRepository.save(post);
        auditLogService.record(
                actor,
                "BLOG_POST_CREATED",
                "BLOG_POST",
                String.valueOf(saved.getId()),
                toAuditJson(saved),
                ipAddress
        );
        return new CrmDetailResponse<>(toDto(saved), adminCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<BlogPostDto> updateBlogPost(Long id, BlogPostRequest request, String ipAddress) {
        User actor = resolveCurrentUser();
        BlogPost post = blogPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blog article not found."));

        applyRequest(post, request, false);
        BlogPost saved = blogPostRepository.save(post);
        auditLogService.record(
                actor,
                "BLOG_POST_UPDATED",
                "BLOG_POST",
                String.valueOf(saved.getId()),
                toAuditJson(saved),
                ipAddress
        );
        return new CrmDetailResponse<>(toDto(saved), adminCapabilities());
    }

    @Override
    @Transactional
    public CrmDetailResponse<BlogPostDto> updateBlogStatus(
            Long id,
            BlogStatusUpdateRequest request,
            String ipAddress
    ) {
        User actor = resolveCurrentUser();
        BlogPost post = blogPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blog article not found."));

        post.setStatus(request.status());
        if (request.status() == BlogPostStatus.PUBLISHED && post.getPublishedAt() == null) {
            post.setPublishedAt(Instant.now());
        }
        BlogPost saved = blogPostRepository.save(post);
        auditLogService.record(
                actor,
                "BLOG_POST_STATUS_UPDATED",
                "BLOG_POST",
                String.valueOf(saved.getId()),
                toAuditJson(saved),
                ipAddress
        );
        return new CrmDetailResponse<>(toDto(saved), adminCapabilities());
    }

    @Override
    @Transactional
    public MessageResponse deleteBlogPost(Long id, String ipAddress) {
        User actor = resolveCurrentUser();
        BlogPost post = blogPostRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Blog article not found."));
        String title = post.getTitle();
        blogPostRepository.delete(post);
        auditLogService.record(
                actor,
                "BLOG_POST_DELETED",
                "BLOG_POST",
                String.valueOf(id),
                "{\"title\":" + quoteJson(title) + "}",
                ipAddress
        );
        return new MessageResponse("Blog post deleted successfully.");
    }

    private void applyRequest(BlogPost post, BlogPostRequest request, boolean isCreate) {
        String cleanTitle = request.title().trim();
        String requestedSlug = helper.trimToNull(request.slug());
        String finalSlug;
        if (requestedSlug != null) {
            String sanitized = sanitizeSlug(requestedSlug);
            boolean conflict = isCreate
                    ? blogPostRepository.existsBySlugIgnoreCase(sanitized)
                    : blogPostRepository.existsBySlugIgnoreCaseAndIdNot(sanitized, post.getId());
            if (conflict) {
                throw new BusinessRuleException(
                        "DUPLICATE_BLOG_SLUG",
                        "Another blog article already uses slug '" + sanitized + "'."
                );
            }
            finalSlug = sanitized;
        } else if (isCreate || post.getSlug() == null || post.getSlug().isBlank()) {
            finalSlug = generateUniqueSlug(cleanTitle, isCreate ? null : post.getId());
        } else {
            finalSlug = post.getSlug();
        }

        BlogPostStatus targetStatus = request.status() != null
                ? request.status()
                : (isCreate ? BlogPostStatus.PUBLISHED : post.getStatus());

        post.setTitle(cleanTitle);
        post.setSlug(finalSlug);
        post.setCategory(request.category().trim());
        post.setAuthorRole(helper.firstNonBlank(request.authorRole(), "Friendship Editorial Team"));
        post.setReadTime(helper.firstNonBlank(request.readTime(), "5 min read"));
        post.setSummary(request.summary().trim());
        post.setStatus(targetStatus);

        if (targetStatus == BlogPostStatus.PUBLISHED && post.getPublishedAt() == null) {
            post.setPublishedAt(Instant.now());
        }

        String explicitLabel = helper.trimToNull(request.publishedLabel());
        if (explicitLabel != null) {
            post.setPublishedLabel(explicitLabel);
        } else if (isCreate || post.getPublishedLabel() == null || post.getPublishedLabel().isBlank()) {
            Instant labelInstant = post.getPublishedAt() != null ? post.getPublishedAt() : Instant.now();
            post.setPublishedLabel(LABEL_DATE_FORMAT.format(labelInstant));
        }

        List<String> cleanTakeaways = request.takeaways() == null
                ? List.of()
                : request.takeaways().stream()
                        .map(String::trim)
                        .filter(item -> !item.isBlank())
                        .toList();

        List<BlogSectionDto> cleanSections = request.sections().stream()
                .map(section -> toSectionDto(section))
                .toList();

        try {
            post.setTakeawaysJson(objectMapper.writeValueAsString(cleanTakeaways));
            post.setSectionsJson(objectMapper.writeValueAsString(cleanSections));
        } catch (Exception ex) {
            throw new BusinessRuleException("BLOG_SERIALIZATION_ERROR", "Unable to store blog article sections.");
        }
    }

    private BlogSectionDto toSectionDto(BlogSectionRequest section) {
        List<String> paragraphs = section.paragraphs().stream()
                .map(String::trim)
                .filter(p -> !p.isBlank())
                .toList();
        if (paragraphs.isEmpty()) {
            throw new BusinessRuleException("INVALID_BLOG_SECTION", "Each blog section must include content.");
        }
        return new BlogSectionDto(section.heading().trim(), paragraphs);
    }

    private String generateUniqueSlug(String title, Long excludeId) {
        String base = sanitizeSlug(title);
        String candidate = base;
        int suffix = 2;
        while (excludeId == null
                ? blogPostRepository.existsBySlugIgnoreCase(candidate)
                : blogPostRepository.existsBySlugIgnoreCaseAndIdNot(candidate, excludeId)) {
            String suffixStr = "-" + suffix;
            int maxBaseLen = Math.max(10, 180 - suffixStr.length());
            String trimmedBase = base.length() > maxBaseLen ? base.substring(0, maxBaseLen) : base;
            candidate = trimmedBase + suffixStr;
            suffix++;
        }
        return candidate;
    }

    private String sanitizeSlug(String raw) {
        String normalized = raw.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (normalized.isBlank()) {
            normalized = "editorial-article";
        }
        return normalized.length() > 180 ? normalized.substring(0, 180) : normalized;
    }

    private BlogPostDto toDto(BlogPost post) {
        List<String> takeaways = readTakeaways(post.getTakeawaysJson());
        List<BlogSectionDto> sections = readSections(post.getSectionsJson());
        return new BlogPostDto(
                post.getId(),
                post.getSlug(),
                post.getTitle(),
                post.getCategory(),
                post.getPublishedLabel(),
                post.getPublishedLabel(),
                post.getPublishedAt(),
                post.getReadTime(),
                post.getAuthorRole(),
                post.getSummary(),
                takeaways,
                sections,
                post.getStatus(),
                post.getCreatedAt(),
                post.getUpdatedAt()
        );
    }

    private List<String> readTakeaways(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private List<BlogSectionDto> readSections(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<BlogSectionDto>>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }

    private boolean matchesSearch(BlogPost post, String searchLower) {
        if (searchLower == null) {
            return true;
        }
        List<String> parts = new ArrayList<>();
        if (post.getTitle() != null) parts.add(post.getTitle());
        if (post.getSummary() != null) parts.add(post.getSummary());
        if (post.getCategory() != null) parts.add(post.getCategory());
        if (post.getAuthorRole() != null) parts.add(post.getAuthorRole());
        return String.join(" ", parts).toLowerCase(Locale.ROOT).contains(searchLower);
    }

    private BlogPostStatus parseStatusFilter(String status) {
        String normalized = normalizeFilterValue(status);
        if (normalized == null || "ALL".equalsIgnoreCase(normalized)) {
            return null;
        }
        try {
            return BlogPostStatus.valueOf(normalized.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("INVALID_BLOG_STATUS", "Invalid blog post status filter: " + status);
        }
    }

    private String normalizeCategoryFilter(String category) {
        String normalized = normalizeFilterValue(category);
        if (normalized == null || "ALL".equalsIgnoreCase(normalized)) {
            return null;
        }
        return normalized;
    }

    private String normalizeFilterValue(String value) {
        return helper.trimToNull(value);
    }

    private Map<String, Object> adminCapabilities() {
        boolean canWrite = SecurityUtils.hasAuthority("*")
                || SecurityUtils.hasAuthority("blogs:write")
                || SecurityUtils.hasAuthority("settings:write");
        return Map.of(
                "canCreate", canWrite,
                "canEdit", canWrite,
                "canPublish", canWrite,
                "canDelete", canWrite
        );
    }

    private User resolveCurrentUser() {
        return SecurityUtils.getCurrentUser()
                .flatMap(details -> userRepository.findByIdAndDeletedAtIsNull(details.getId()))
                .orElse(null);
    }

    private String toAuditJson(BlogPost post) {
        return "{\"slug\":" + quoteJson(post.getSlug())
                + ",\"title\":" + quoteJson(post.getTitle())
                + ",\"status\":" + quoteJson(post.getStatus().name()) + "}";
    }

    private String quoteJson(String val) {
        if (val == null) {
            return "null";
        }
        return "\"" + val.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
    }
}
