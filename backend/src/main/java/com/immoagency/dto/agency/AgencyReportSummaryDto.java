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

/** Signalement dans la file de l’agence. */
public record AgencyReportSummaryDto(UUID id, String reference, String title, ReportCategory category, Urgency urgency, ReportStatus status, Instant createdAt, Instant updatedAt, Instant scheduledAt, Integer feedbackRating, Instant feedbackAt, Instant resolvedAt, UUID assigneeId, String assigneeName, UUID unitId, String unitNumber, Integer unitFloor, String buildingName, UUID residenceId, String residenceName, String residentName, String residentPhone, String residentEmail, ResidentActivity residentActivity, Instant residentActivityAt, UUID agencyId, String agencyName) {}
