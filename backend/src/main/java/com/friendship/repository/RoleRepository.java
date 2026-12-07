package com.friendship.repository;

import com.friendship.entity.Role;
import com.friendship.enums.RoleCode;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoleRepository extends JpaRepository<Role, Long> {
    Optional<Role> findByCode(RoleCode code);

    List<Role> findAllByOrderByIdAsc();
}
