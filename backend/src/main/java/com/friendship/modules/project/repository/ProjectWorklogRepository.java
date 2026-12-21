package com.friendship.modules.project.repository;

import com.friendship.modules.project.entity.ProjectWorklog;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectWorklogRepository extends JpaRepository<ProjectWorklog, Long> {

    Optional<ProjectWorklog> findByIdAndUserId(Long id, Long userId);

    Page<ProjectWorklog> findByProjectId(Long projectId, Pageable pageable);

    Page<ProjectWorklog> findByUserId(Long userId, Pageable pageable);

    @Query("SELECT w FROM ProjectWorklog w WHERE w.project.id = :projectId " +
            "AND (:dateFrom IS NULL OR w.workDate >= :dateFrom) " +
            "AND (:dateTo IS NULL OR w.workDate <= :dateTo) " +
            "ORDER BY w.workDate DESC")
    Page<ProjectWorklog> findByProjectAndDateRange(
            @Param("projectId") Long projectId,
            @Param("dateFrom") LocalDate dateFrom,
            @Param("dateTo") LocalDate dateTo,
            Pageable pageable
    );

    @Query("SELECT SUM(w.hours) FROM ProjectWorklog w WHERE w.project.id = :projectId " +
            "AND (:dateFrom IS NULL OR w.workDate >= :dateFrom) " +
            "AND (:dateTo IS NULL OR w.workDate <= :dateTo)")
    BigDecimal sumHoursByProjectAndDateRange(
            @Param("projectId") Long projectId,
            @Param("dateFrom") LocalDate dateFrom,
            @Param("dateTo") LocalDate dateTo
    );

    @Query("SELECT w FROM ProjectWorklog w WHERE w.project.id = :projectId " +
            "AND (:dateFrom IS NULL OR w.workDate >= :dateFrom) " +
            "AND (:dateTo IS NULL OR w.workDate <= :dateTo)")
    List<ProjectWorklog> findByProjectIdAndWorkDateBetween(
            @Param("projectId") Long projectId,
            @Param("dateFrom") LocalDate dateFrom,
            @Param("dateTo") LocalDate dateTo
    );
}
