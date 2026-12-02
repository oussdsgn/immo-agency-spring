package com.immoagency.repository;

import com.immoagency.entity.Building;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BuildingRepository extends JpaRepository<Building, UUID> {
    List<Building> findByResidenceIdOrderByNameAsc(UUID residenceId);

    List<Building> findAllByOrderByNameAsc();

    boolean existsByResidenceIdAndNameIgnoreCase(UUID residenceId, String name);
}
