package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Annonce bilingue. */
public record AnnouncementDto(UUID id, UUID residenceId, String residenceName, String titleFr, String titleAr, String bodyFr, String bodyAr, boolean important, Instant publishedAt) {}
