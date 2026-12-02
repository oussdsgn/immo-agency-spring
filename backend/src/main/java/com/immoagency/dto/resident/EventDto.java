package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Étape de l’historique. */
public record EventDto(UUID id, ReportStatus status, Instant at, String note, EventSource source, String technicianName, Instant scheduledAt) {}
