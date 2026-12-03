package com.immoagency.repository;

import com.immoagency.entity.Announcement;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AnnouncementRepository extends JpaRepository<Announcement, UUID> {
    @Query("select a from Announcement a left join fetch a.residence left join fetch a.agency order by a.publishedAt desc")
    List<Announcement> findAllWithResidence();

    /** Annonces visibles d’un résident : ses résidences, toutes les résidences de leurs agences, ou toutes les agences. */
    @Query("""
            select a from Announcement a left join fetch a.residence r left join fetch a.agency g
            where r.id in :residenceIds or (r is null and (g is null or g.id in :agencyIds))
            order by a.publishedAt desc""")
    List<Announcement> findForResidences(@Param("residenceIds") List<UUID> residenceIds, @Param("agencyIds") List<UUID> agencyIds);
}
