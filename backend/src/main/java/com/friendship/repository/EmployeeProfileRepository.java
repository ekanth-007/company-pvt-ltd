package com.friendship.repository;

import com.friendship.entity.EmployeeProfile;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface EmployeeProfileRepository extends JpaRepository<EmployeeProfile, Long>, JpaSpecificationExecutor<EmployeeProfile> {

    Optional<EmployeeProfile> findByUserId(Long userId);

    boolean existsByUserId(Long userId);

    @Query("SELECT DISTINCT e.department FROM EmployeeProfile e WHERE e.department IS NOT NULL ORDER BY e.department ASC")
    List<String> findDistinctDepartments();
}
