package com.friendship.entity;

import com.friendship.enums.BlogPostStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "blog_posts")
public class BlogPost extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 180)
    private String slug;

    @Column(nullable = false, length = 220)
    private String title;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(name = "published_label", nullable = false, length = 80)
    private String publishedLabel = "Editorial Guide";

    @Column(name = "read_time", nullable = false, length = 40)
    private String readTime = "5 min read";

    @Column(name = "author_role", nullable = false, length = 120)
    private String authorRole = "Friendship Editorial Team";

    @Column(nullable = false, length = 1000)
    private String summary;

    @Column(name = "takeaways_json", nullable = false, columnDefinition = "TEXT")
    private String takeawaysJson = "[]";

    @Column(name = "sections_json", nullable = false, columnDefinition = "LONGTEXT")
    private String sectionsJson = "[]";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private BlogPostStatus status = BlogPostStatus.PUBLISHED;

    @Column(name = "published_at")
    private Instant publishedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;
}
