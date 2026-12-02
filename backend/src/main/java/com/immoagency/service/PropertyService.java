package com.immoagency.service;

import com.immoagency.dto.resident.ClaimUnitRequest;
import com.immoagency.dto.resident.PropertyDto;
import java.util.List;
import java.util.UUID;

/** Logements du résident connecté. */
public interface PropertyService {
    List<PropertyDto> myProperties();

    PropertyDto myProperty(UUID unitId);

    PropertyDto claim(ClaimUnitRequest request);
}
