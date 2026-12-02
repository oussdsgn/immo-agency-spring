package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Notification. */
public record NotificationDto(UUID id, NotificationType type, Instant at, boolean read, UUID reportId, UUID unitId, ReportStatus status, UUID announcementId) {}
