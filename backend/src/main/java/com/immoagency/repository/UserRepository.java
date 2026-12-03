package com.immoagency.repository;

import com.immoagency.entity.User;
import com.immoagency.entity.enums.Role;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    long countByRole(Role role);

    List<User> findByRoleInOrderByCreatedAtAsc(List<Role> roles);

    @Query("select u.role, count(u) from User u group by u.role")
    List<Object[]> countPerRole();

    List<User> findAllByOrderByCreatedAtDesc();
}
