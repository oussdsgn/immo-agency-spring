package com.immoagency.repository;

import com.immoagency.entity.AgencyDocument;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AgencyDocumentRepository extends JpaRepository<AgencyDocument, UUID> {

    /** Liste sans le contenu des fichiers. */
    interface Summary {
        UUID getId();
        String getName();
        String getCategory();
        String getContentType();
        int getSizeBytes();
        Instant getUploadedAt();
        String getUploadedBy();
    }

    @Query("select d.id as id, d.name as name, d.category as category, d.contentType as contentType, d.sizeBytes as sizeBytes, "
            + "d.uploadedAt as uploadedAt, d.uploadedBy as uploadedBy from AgencyDocument d where d.agencyId = :agencyId order by d.uploadedAt desc")
    List<Summary> summaries(@Param("agencyId") UUID agencyId);

    Optional<AgencyDocument> findByIdAndAgencyId(UUID id, UUID agencyId);

    @Query("select d.agencyId, count(d) from AgencyDocument d group by d.agencyId")
    List<Object[]> countPerAgency();
}
