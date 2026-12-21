package com.friendship.repository;

import com.friendship.entity.BlogPost;
import com.friendship.enums.BlogPostStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BlogPostRepository extends JpaRepository<BlogPost, Long> {

    boolean existsBySlugIgnoreCase(String slug);

    boolean existsBySlugIgnoreCaseAndIdNot(String slug, Long id);

    Optional<BlogPost> findBySlugIgnoreCaseAndStatus(String slug, BlogPostStatus status);

    List<BlogPost> findByStatusOrderByPublishedAtDescCreatedAtDesc(BlogPostStatus status);

    long countByStatus(BlogPostStatus status);

    @Query("""
            SELECT b FROM BlogPost b
            WHERE (:status IS NULL OR b.status = :status)
              AND (:category IS NULL OR LOWER(b.category) = LOWER(:category))
              AND (:search IS NULL
                   OR LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(b.slug) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(b.summary) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(b.authorRole) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<BlogPost> searchAdminBlogs(
            @Param("status") BlogPostStatus status,
            @Param("category") String category,
            @Param("search") String search,
            Pageable pageable
    );
}
