package com.immoagency.repository;

import com.immoagency.entity.Technician;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TechnicianRepository extends JpaRepository<Technician, UUID> {
    List<Technician> findAllByOrderByNameAsc();

    List<Technician> findByActiveTrueOrderByNameAsc();

    long countByActiveTrue();
}
