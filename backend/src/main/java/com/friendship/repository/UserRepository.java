package com.friendship.repository;

import com.friendship.entity.User;
import com.friendship.enums.RoleCode;
import com.friendship.enums.UserStatus;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);

    Optional<User> findFirstByFullNameIgnoreCaseAndDeletedAtIsNull(String fullName);

    Optional<User> findByIdAndDeletedAtIsNull(Long id);

    boolean existsByEmailIgnoreCaseAndDeletedAtIsNull(String email);

    long countByDeletedAtIsNull();

    long countByStatusAndDeletedAtIsNull(UserStatus status);

    @Query("SELECT COUNT(DISTINCT u) FROM User u JOIN u.roles r WHERE r.code = :roleCode AND u.status = com.friendship.enums.UserStatus.ACTIVE AND u.deletedAt IS NULL")
    long countActiveUsersByRole(@Param("roleCode") RoleCode roleCode);
}
