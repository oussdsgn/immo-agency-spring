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
    /** Active ou suspend une agence : ses agents perdent l’accès à l’espace agence pendant la suspension. */
    AgencyDto setStatus(UUID id, com.immoagency.dto.admin.AgencyStatusRequest request);

    void delete(UUID id);
}
