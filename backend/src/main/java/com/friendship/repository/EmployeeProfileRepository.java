package com.friendship.repository;

import com.friendship.entity.EmployeeProfile;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeProfileRepository extends JpaRepository<EmployeeProfile, Long>, JpaSpecificationExecutor<EmployeeProfile> {

    Optional<EmployeeProfile> findByUserId(Long userId);

    @Query("SELECT e FROM EmployeeProfile e JOIN FETCH e.user u WHERE LOWER(e.employeeCode) = LOWER(:employeeCode) AND u.deletedAt IS NULL")
    Optional<EmployeeProfile> findByEmployeeCodeIgnoreCaseAndUserDeletedAtIsNull(@Param("employeeCode") String employeeCode);

    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);

    @Query("SELECT e.user.id FROM EmployeeProfile e")
    List<Long> findAllUserIds();

    @Query("SELECT DISTINCT e.department FROM EmployeeProfile e WHERE e.user.deletedAt IS NULL AND e.department IS NOT NULL AND TRIM(e.department) <> '' ORDER BY e.department ASC")
    List<String> findDistinctDepartments();
}
