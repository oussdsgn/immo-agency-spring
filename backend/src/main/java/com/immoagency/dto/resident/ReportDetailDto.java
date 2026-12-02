package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Signalement complet vu par le résident. */
public record ReportDetailDto(UUID id, String reference, UUID unitId, String residenceName, String buildingName, String unitNumber, Integer unitFloor, ReportCategory category, String title, String description, LocationInProperty location, Urgency urgency, ReportStatus status, Instant createdAt, Instant updatedAt, String technicianName, Instant scheduledAt, FeedbackDto feedback, List<EventDto> events, List<MessageDto> messages, List<PhotoDto> photos) {}
