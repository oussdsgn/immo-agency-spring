package com.immoagency.dto.admin;

import java.time.Instant;
import java.util.UUID;

/** Agence avec son statut (active ou suspendue, et pourquoi) et ses chiffres clés. */
public record AgencyDto(UUID id, String name, String city, String phone, String email, Instant createdAt,
        boolean active, Instant suspendedAt, String suspensionReason,
        long residences, long units, long residents, long agents, long openReports) {}
