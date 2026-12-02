package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Avis du résident après résolution, ou « le problème persiste ». */
public record FeedbackRequest(boolean fixed, @Min(1) @Max(5) Integer rating, @Size(max = 500) String comment) {}
