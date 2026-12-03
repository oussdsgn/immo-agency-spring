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

/**
 * Nouvelle annonce bilingue. Sans résidence : toutes les résidences de l’agence de l’agent ;
 * pour l’administrateur, toutes celles de agencyId, ou de toutes les agences si agencyId est nul.
 */
public record AnnouncementRequest(UUID residenceId, UUID agencyId, @NotBlank @Size(min = 3, max = 120) String titleFr, @NotBlank @Size(max = 120) String titleAr, @NotBlank @Size(min = 3, max = 2000) String bodyFr, @NotBlank @Size(max = 2000) String bodyAr, boolean important) {}
