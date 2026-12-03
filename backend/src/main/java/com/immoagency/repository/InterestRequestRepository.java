package com.immoagency.repository;

import com.immoagency.entity.InterestRequest;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface InterestRequestRepository extends JpaRepository<InterestRequest, UUID> {
    @Query("select i from InterestRequest i join fetch i.listing l join fetch l.agency order by i.at desc")
    List<InterestRequest> findAllWithListing();

    long countByHandledFalse();
}
