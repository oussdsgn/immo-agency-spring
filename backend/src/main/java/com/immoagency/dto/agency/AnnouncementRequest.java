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

/** Nouvelle annonce bilingue ; sans résidence, elle est envoyée à toutes les résidences. */
public record AnnouncementRequest(UUID residenceId, @NotBlank @Size(min = 3, max = 120) String titleFr, @NotBlank @Size(max = 120) String titleAr, @NotBlank @Size(min = 3, max = 2000) String bodyFr, @NotBlank @Size(max = 2000) String bodyAr, boolean important) {}
