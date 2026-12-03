package com.immoagency.repository;

import com.immoagency.entity.Announcement;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AnnouncementRepository extends JpaRepository<Announcement, UUID> {
    @Query("select a from Announcement a left join fetch a.residence order by a.publishedAt desc")
    List<Announcement> findAllWithResidence();

    @Query("select a from Announcement a left join fetch a.residence r where r is null or r.id in :residenceIds order by a.publishedAt desc")
    List<Announcement> findForResidences(@Param("residenceIds") List<UUID> residenceIds);
}
