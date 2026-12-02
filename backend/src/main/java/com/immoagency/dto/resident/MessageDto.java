package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Message d’un signalement. */
public record MessageDto(UUID id, AuthorKind author, String authorName, String body, Instant at, boolean infoRequest) {}
