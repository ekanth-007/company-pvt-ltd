package com.friendship.modules.finance.repository;

import com.friendship.modules.finance.entity.EmployeeCompensation;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeCompensationRepository extends JpaRepository<EmployeeCompensation, Long> {

    Optional<EmployeeCompensation> findByEmployeeId(Long employeeId);

    List<EmployeeCompensation> findAllByOrderByEmployeeIdAsc();
}
