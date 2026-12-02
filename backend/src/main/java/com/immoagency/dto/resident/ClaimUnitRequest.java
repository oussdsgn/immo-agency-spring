package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Rattachement à un logement avec un code. */
public record ClaimUnitRequest(@NotBlank @Pattern(regexp = "^[A-Za-z0-9]{8}$", message = "le code logement fait 8 caractères") String code, @NotNull Occupancy occupancy) {}
