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

/** Planification d’une intervention. */
public record DispatchRequest(@NotNull UUID technicianId, @NotNull Instant scheduledAt, @Size(max = 500) String note) {}
