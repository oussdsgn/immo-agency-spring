package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Signalement dans une liste. */
public record ReportSummaryDto(UUID id, String reference, UUID unitId, String residenceName, String buildingName, String unitNumber, ReportCategory category, String title, ReportStatus status, Urgency urgency, LocationInProperty location, Instant createdAt, Instant updatedAt, Instant feedbackAt) {}
