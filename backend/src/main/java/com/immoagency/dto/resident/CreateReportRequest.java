package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Nouveau signalement. clientId rend l’envoi idempotent : un renvoi ne crée pas de doublon. */
public record CreateReportRequest(UUID clientId, @NotNull UUID unitId, @NotNull ReportCategory category, @NotBlank @Size(min = 5, max = 80) String title, @NotBlank @Size(min = 15, max = 1000) String description, @NotNull LocationInProperty location, @NotNull Urgency urgency, @Size(max = 4) List<@Valid PhotoUpload> photos) {}
