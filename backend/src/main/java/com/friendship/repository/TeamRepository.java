package com.friendship.repository;

import com.friendship.entity.Team;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeamRepository extends JpaRepository<Team, Long> {

    List<Team> findAllByOrderByNameAsc();

    @Query("""
            SELECT DISTINCT t FROM Team t
            LEFT JOIN t.department d
            WHERE t.leader.id = :userId
               OR d.headUser.id = :userId
               OR EXISTS (
                   SELECT 1 FROM TeamMember tm
                   WHERE tm.team.id = t.id AND tm.user.id = :userId
               )
            ORDER BY t.name ASC
            """)
    List<Team> findAccessibleToUser(@Param("userId") Long userId);

    boolean existsByNameIgnoreCase(String name);
}
