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

/** Résidence dans la liste. */
public record ResidenceSummaryDto(UUID id, String name, String address, String city, String palette, String style, int floors, String photo, UUID agencyId, String agencyName, int buildingCount, int unitCount, long openReports, long residentCount) {}
