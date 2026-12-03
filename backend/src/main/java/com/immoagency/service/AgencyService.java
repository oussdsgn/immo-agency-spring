package com.immoagency.service;

import com.immoagency.dto.admin.AgencyDocumentDto;
import com.immoagency.dto.admin.AgencyDto;
import com.immoagency.dto.admin.AgencyRequest;
import com.immoagency.dto.admin.AgencyStatusRequest;
import com.immoagency.entity.AgencyDocument;
import com.immoagency.entity.AgencyImage;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Gestion des agences (nos clients) par l’administrateur : fiche, contrat, images, documents. */
public interface AgencyService {

    List<AgencyDto> list();

    AgencyDto get(UUID id);

    AgencyDto create(AgencyRequest request);

    AgencyDto update(UUID id, AgencyRequest request);

    /** Active ou suspend une agence : ses agents perdent l’accès à l’espace agence pendant la suspension. */
    AgencyDto setStatus(UUID id, AgencyStatusRequest request);

    /** Uniquement une agence sans résidence ; ses agents sont détachés, ses techniciens et biens supprimés. */
    void delete(UUID id);

    /** Logo ou photo de couverture (public : affiché dans une balise img). */
    Optional<AgencyImage> image(UUID agencyId, String kind);

    List<AgencyDocumentDto> documents(UUID agencyId);

    AgencyDocumentDto addDocument(UUID agencyId, String fileName, String category, byte[] data);

    AgencyDocument document(UUID agencyId, UUID documentId);

    void deleteDocument(UUID agencyId, UUID documentId);
}
