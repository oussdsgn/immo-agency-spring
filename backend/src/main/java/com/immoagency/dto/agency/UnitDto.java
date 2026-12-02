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

/** Logement, son code d’accès et ses occupants. */
public record UnitDto(UUID id, Integer floor, String number, BigDecimal areaSqm, Integer rooms, String accessCode, List<MemberDto> occupants) {}
