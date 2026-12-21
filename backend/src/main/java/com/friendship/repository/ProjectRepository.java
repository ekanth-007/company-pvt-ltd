package com.friendship.repository;

import com.friendship.entity.Project;
import com.friendship.enums.ProjectStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectRepository extends JpaRepository<Project, Long>, JpaSpecificationExecutor<Project> {

    Optional<Project> findByIdAndDeletedAtIsNull(Long id);

    boolean existsByCodeIgnoreCase(String code);

    List<Project> findByOrganizationIdAndDeletedAtIsNullOrderByUpdatedAtDesc(Long organizationId);

    List<Project> findByOrganizationId(Long organizationId);

    @Query("""
            SELECT DISTINCT p FROM Project p
            LEFT JOIN ProjectMember pm ON pm.project.id = p.id
            WHERE p.deletedAt IS NULL
              AND (p.owner.id = :userId OR pm.user.id = :userId)
            ORDER BY p.updatedAt DESC
            """)
    List<Project> findAssignedToUser(@Param("userId") Long userId);

    @Query("""
            SELECT COUNT(DISTINCT p) FROM Project p
            LEFT JOIN ProjectMember pm ON pm.project.id = p.id
            WHERE p.deletedAt IS NULL
              AND p.status = :status
              AND (p.owner.id = :userId OR pm.user.id = :userId)
            """)
    long countAssignedByStatus(@Param("userId") Long userId, @Param("status") ProjectStatus status);

    @Query("SELECT DISTINCT p.organization.name FROM Project p WHERE p.deletedAt IS NULL ORDER BY p.organization.name ASC")
    List<String> findDistinctClientNames();
}
