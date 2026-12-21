package com.friendship.controller;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BlogPostRequest;
import com.friendship.dto.request.BlogPostRequest.BlogStatusUpdateRequest;
import com.friendship.dto.response.BlogPostDto;
import com.friendship.dto.response.CrmDetailResponse;
import com.friendship.service.BlogPostService;
import com.friendship.util.RequestUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/blogs")
@RequiredArgsConstructor
@Tag(name = "Admin Blogs", description = "Admin CMS endpoints for creating, editing, publishing, and deleting blog articles")
public class AdminBlogController {

    private final BlogPostService blogPostService;

    @GetMapping
    @PreAuthorize("hasAnyAuthority('*', 'blogs:read', 'settings:read')")
    @Operation(summary = "List blog articles for Admin management")
    public ResponseEntity<PagedResponse<BlogPostDto>> listAdminBlogs(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "1") Integer page,
            @RequestParam(defaultValue = "10") Integer pageSize
    ) {
        return ResponseEntity.ok(blogPostService.listAdminBlogs(search, status, category, page, pageSize));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'blogs:read', 'settings:read')")
    @Operation(summary = "Get a single blog article by ID for editing")
    public ResponseEntity<CrmDetailResponse<BlogPostDto>> getAdminBlog(@PathVariable Long id) {
        return ResponseEntity.ok(blogPostService.getAdminBlog(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('*', 'blogs:write', 'settings:write')")
    @Operation(summary = "Create a new blog article")
    public ResponseEntity<CrmDetailResponse<BlogPostDto>> createBlogPost(
            @Valid @RequestBody BlogPostRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(blogPostService.createBlogPost(request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'blogs:write', 'settings:write')")
    @Operation(summary = "Update an existing blog article")
    public ResponseEntity<CrmDetailResponse<BlogPostDto>> updateBlogPost(
            @PathVariable Long id,
            @Valid @RequestBody BlogPostRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(blogPostService.updateBlogPost(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyAuthority('*', 'blogs:write', 'settings:write')")
    @Operation(summary = "Publish, unpublish (draft), or archive a blog article")
    public ResponseEntity<CrmDetailResponse<BlogPostDto>> updateBlogStatus(
            @PathVariable Long id,
            @Valid @RequestBody BlogStatusUpdateRequest request,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(blogPostService.updateBlogStatus(id, request, RequestUtils.resolveClientIp(httpRequest)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('*', 'blogs:write', 'settings:write')")
    @Operation(summary = "Delete a blog article")
    public ResponseEntity<MessageResponse> deleteBlogPost(
            @PathVariable Long id,
            HttpServletRequest httpRequest
    ) {
        return ResponseEntity.ok(blogPostService.deleteBlogPost(id, RequestUtils.resolveClientIp(httpRequest)));
    }
}
