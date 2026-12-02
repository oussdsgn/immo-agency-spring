package com.immoagency.service;

import com.immoagency.dto.agency.StaffDto;
import com.immoagency.entity.enums.Role;
import java.util.List;
import java.util.UUID;

public interface StaffService {
    List<StaffDto> team();

    StaffDto changeRole(UUID userId, Role role);
}
