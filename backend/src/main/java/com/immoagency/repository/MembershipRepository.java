package com.immoagency.repository;

import com.immoagency.entity.Membership;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MembershipRepository extends JpaRepository<Membership, UUID> {
    boolean existsByUserIdAndUnitId(UUID userId, UUID unitId);

    Optional<Membership> findByUserIdAndUnitId(UUID userId, UUID unitId);

    @Query("select m from Membership m join fetch m.unit u join fetch u.building b join fetch b.residence r join fetch r.agency where m.user.id = :userId order by m.createdAt")
    List<Membership> findForUser(@Param("userId") UUID userId);

    @Query("select m from Membership m join fetch m.user where m.unit.id = :unitId")
    List<Membership> findByUnit(@Param("unitId") UUID unitId);

    @Query("select m from Membership m join fetch m.user join fetch m.unit u where u.building.residence.id = :residenceId")
    List<Membership> findByResidence(@Param("residenceId") UUID residenceId);

    @Query("select distinct m.user.id from Membership m where m.unit.building.residence.id = :residenceId")
    List<UUID> findUserIdsInResidence(@Param("residenceId") UUID residenceId);

    @Query("select count(m) > 0 from Membership m where m.user.id = :userId and m.unit.building.residence.id = :residenceId")
    boolean isInResidence(@Param("userId") UUID userId, @Param("residenceId") UUID residenceId);

    @Query("select m.user.id, count(m) from Membership m group by m.user.id")
    List<Object[]> countUnitsPerUser();

    @Query("select distinct m.user.id from Membership m where m.unit.building.residence.agency.id = :agencyId")
    List<UUID> findUserIdsInAgency(@Param("agencyId") UUID agencyId);

    /** Agences des résidences où l’utilisateur a un logement. */
    @Query("select distinct m.unit.building.residence.agency from Membership m where m.user.id = :userId")
    List<com.immoagency.entity.Agency> findAgenciesOfUser(@Param("userId") UUID userId);

    @Query("select m.user.id, m.unit.building.residence.agency.name from Membership m")
    List<Object[]> agencyNamePerUser();

    @Query("select distinct m.user.id from Membership m")
    List<UUID> findAllUserIds();

    @Query("select m.unit.building.residence.id, count(distinct m.user.id) from Membership m group by m.unit.building.residence.id")
    List<Object[]> countResidentsPerResidence();

    @Query("select count(distinct m.unit.id) from Membership m")
    long countOccupiedUnits();

    @Query("select m.unit.building.residence.agency.id, count(distinct m.user.id) from Membership m group by m.unit.building.residence.agency.id")
    List<Object[]> countResidentsPerAgency();
}
