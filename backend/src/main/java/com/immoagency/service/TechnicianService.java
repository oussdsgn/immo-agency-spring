package com.immoagency.service;

import com.immoagency.dto.agency.TechnicianDto;
import com.immoagency.dto.agency.TechnicianRequest;
import java.util.List;
import java.util.UUID;

public interface TechnicianService {
    List<TechnicianDto> list(boolean includeInactive);

    TechnicianDto create(TechnicianRequest request);

    TechnicianDto setActive(UUID id, boolean active);
}
