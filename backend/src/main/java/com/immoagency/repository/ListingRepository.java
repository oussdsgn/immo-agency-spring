package com.immoagency.repository;

import com.immoagency.entity.Listing;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ListingRepository extends JpaRepository<Listing, UUID> {
    List<Listing> findByPublishedTrueOrderByCreatedAtDesc();

    long countByPublishedTrue();
}
