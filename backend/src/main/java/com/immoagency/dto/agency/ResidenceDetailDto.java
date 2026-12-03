package com.immoagency.dto.agency;

import com.immoagency.dto.resident.*;
import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Résidence avec ses bâtiments, logements et occupants. */
public record ResidenceDetailDto(UUID id, String name, String address, String city, String managerName, String phone, String email, String emergencyPhone, String guardPhone, Set<String> amenities, String palette, String style, int floors, String photo, UUID agencyId, String agencyName, List<BuildingDto> buildings) {}
