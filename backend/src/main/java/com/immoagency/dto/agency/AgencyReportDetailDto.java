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

/** Fiche complète d’un signalement pour l’agence. */
public record AgencyReportDetailDto(AgencyReportSummaryDto summary, String description, LocationInProperty location, String feedbackComment, List<ReportStatus> allowedTransitions, List<EventDto> events, List<MessageDto> messages, List<PhotoDto> photos) {}
