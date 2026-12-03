package com.immoagency.service;

import com.immoagency.dto.admin.AgencyDto;
import com.immoagency.dto.admin.AgencyRequest;
import java.util.List;
import java.util.UUID;

/** Gestion des agences par l’administrateur. */
public interface AgencyService {

    List<AgencyDto> list();

    AgencyDto create(AgencyRequest request);

    AgencyDto update(UUID id, AgencyRequest request);

    /** Uniquement une agence sans résidence ; ses agents sont détachés, ses techniciens et biens supprimés. */
    void delete(UUID id);
}
