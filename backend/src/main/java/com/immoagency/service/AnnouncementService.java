package com.immoagency.service;

import com.immoagency.dto.agency.AnnouncementRequest;
import com.immoagency.dto.resident.AnnouncementDto;
import java.util.List;
import java.util.UUID;

public interface AnnouncementService {
    List<AnnouncementDto> forCurrentResident();

    List<AnnouncementDto> all();

    AnnouncementDto publish(AnnouncementRequest request);

    void delete(UUID id);
}
