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

/** Nouveau logement. */
public record UnitRequest(@NotBlank @Size(max = 20) String number, @Min(-5) @Max(200) Integer floor, @DecimalMin("1") @DecimalMax("99999") BigDecimal areaSqm, @Min(1) @Max(50) Integer rooms) {}
