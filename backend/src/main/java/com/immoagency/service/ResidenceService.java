package com.immoagency.service;

import com.immoagency.dto.agency.*;
import java.util.List;
import java.util.UUID;

/** Gestion du parc : résidences, bâtiments, logements, codes d’accès, occupants. */
public interface ResidenceService {
    List<ResidenceSummaryDto> list();

    ResidenceDetailDto get(UUID id);

    ResidenceDetailDto create(ResidenceRequest request);

    ResidenceDetailDto update(UUID id, ResidenceRequest request);

    void delete(UUID id);

    ResidenceDetailDto addBuilding(UUID residenceId, BuildingRequest request);

    void deleteBuilding(UUID buildingId);

    UnitDto addUnit(UUID buildingId, UnitRequest request);

    void deleteUnit(UUID unitId);

    String regenerateCode(UUID unitId);

    void removeMember(UUID unitId, UUID userId);
}
