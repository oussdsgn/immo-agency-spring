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

    /** Utilisateur et son agence (statut compris), pour l’authentification de chaque requête. */
    @org.springframework.data.jpa.repository.Query("select u from User u left join fetch u.agency where u.id = :id")
    Optional<User> findWithAgencyById(@org.springframework.data.repository.query.Param("id") UUID id);

    boolean existsByEmailIgnoreCase(String email);

    long countByRole(Role role);

    List<User> findByRoleInOrderByCreatedAtAsc(List<Role> roles);

    @Query("select u.role, count(u) from User u group by u.role")
    List<Object[]> countPerRole();

    List<User> findAllByOrderByCreatedAtDesc();

    @org.springframework.data.jpa.repository.Query("select u.agency.id, count(u) from User u where u.role = com.immoagency.entity.enums.Role.AGENT and u.agency is not null group by u.agency.id")
    List<Object[]> countAgentsPerAgency();
}
