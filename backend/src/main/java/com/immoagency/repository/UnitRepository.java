package com.immoagency.repository;

import com.immoagency.entity.Unit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UnitRepository extends JpaRepository<Unit, UUID> {
    Optional<Unit> findByAccessCode(String accessCode);

    boolean existsByAccessCode(String accessCode);

    List<Unit> findByBuildingId(UUID buildingId);

    @Query("select u from Unit u join fetch u.building b where b.residence.id = :residenceId")
    List<Unit> findByResidence(@Param("residenceId") UUID residenceId);

    @Query("select count(u) from Unit u where u.building.residence.id = :residenceId")
    long countByResidence(@Param("residenceId") UUID residenceId);

    @Query("select u.building.residence.agency.id, count(u) from Unit u group by u.building.residence.agency.id")
    List<Object[]> countPerAgency();
}
