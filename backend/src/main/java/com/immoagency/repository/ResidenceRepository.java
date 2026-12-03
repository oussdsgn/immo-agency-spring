package com.immoagency.repository;

import com.immoagency.entity.Residence;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResidenceRepository extends JpaRepository<Residence, UUID> {
    List<Residence> findAllByOrderByNameAsc();

    @org.springframework.data.jpa.repository.Query("select r.agency.id, count(r) from Residence r group by r.agency.id")
    List<Object[]> countPerAgency();

    boolean existsByAgencyId(java.util.UUID agencyId);
}
