package com.immoagency.repository;

import com.immoagency.entity.Residence;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidenceRepository extends JpaRepository<Residence, UUID> {
    List<Residence> findAllByOrderByNameAsc();
}
