package com.friendship.repository;

import com.friendship.entity.Designation;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DesignationRepository extends JpaRepository<Designation, Long> {

    List<Designation> findAllByOrderByNameAsc();

    List<Designation> findByDepartmentIdOrderByNameAsc(Long departmentId);

    boolean existsByNameIgnoreCase(String name);
}
