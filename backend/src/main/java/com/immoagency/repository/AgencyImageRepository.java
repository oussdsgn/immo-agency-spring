package com.immoagency.repository;

import com.immoagency.entity.AgencyImage;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AgencyImageRepository extends JpaRepository<AgencyImage, UUID> {
    Optional<AgencyImage> findByAgencyIdAndKind(UUID agencyId, String kind);
    void deleteByAgencyIdAndKind(UUID agencyId, String kind);
}
