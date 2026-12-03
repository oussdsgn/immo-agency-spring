package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Logement rattaché au résident connecté. */
public record PropertyDto(UUID id, UUID residenceId, String residenceName, String buildingName, Integer floor, String unit, String address, String city, BigDecimal areaSqm, Integer rooms, Occupancy occupancy, String palette, String style, int floors, String photo, ResidenceContactDto contact, Set<String> amenities, String agencyName, String agencyPhone) {}
