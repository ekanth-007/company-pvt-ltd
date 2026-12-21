package com.friendship.service;

import com.friendship.dto.MessageResponse;
import com.friendship.dto.PagedResponse;
import com.friendship.dto.request.BlogPostRequest;
import com.friendship.dto.request.BlogPostRequest.BlogStatusUpdateRequest;
import com.friendship.dto.response.BlogPostDto;
import com.friendship.dto.response.CrmDetailResponse;
import java.util.Map;

public interface BlogPostService {

    Map<String, Object> listPublicBlogs(String category, String search);

    BlogPostDto getPublicBlogBySlug(String slug);

    PagedResponse<BlogPostDto> listAdminBlogs(String search, String status, String category, Integer page, Integer pageSize);

    CrmDetailResponse<BlogPostDto> getAdminBlog(Long id);

    CrmDetailResponse<BlogPostDto> createBlogPost(BlogPostRequest request, String ipAddress);

    CrmDetailResponse<BlogPostDto> updateBlogPost(Long id, BlogPostRequest request, String ipAddress);

    CrmDetailResponse<BlogPostDto> updateBlogStatus(Long id, BlogStatusUpdateRequest request, String ipAddress);

    MessageResponse deleteBlogPost(Long id, String ipAddress);
}
