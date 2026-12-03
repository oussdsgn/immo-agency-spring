package com.immoagency.repository;

import com.immoagency.entity.Agency;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AgencyRepository extends JpaRepository<Agency, UUID> {
    List<Agency> findAllByOrderByNameAsc();

    Optional<Agency> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);
}
