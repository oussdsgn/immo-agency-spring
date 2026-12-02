package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Photo d’un signalement (data URL). */
public record PhotoDto(UUID id, UUID messageId, String name, int sizeBytes, AuthorKind addedBy, Instant at, String dataUrl) {}
