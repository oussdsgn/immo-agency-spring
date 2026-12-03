package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Annonce bilingue ; residenceId nul = toutes les résidences de l’agence (agencyName), ou de toutes les agences si agencyName est nul. */
public record AnnouncementDto(UUID id, UUID residenceId, String residenceName, UUID agencyId, String agencyName, String titleFr, String titleAr, String bodyFr, String bodyAr, boolean important, Instant publishedAt, int recipients) {}
