package com.immoagency.dto.admin;

import java.time.Instant;
import java.util.UUID;

/** Agence avec ses chiffres : résidences, logements, résidents, agents et signalements ouverts. */
public record AgencyDto(UUID id, String name, String city, String phone, String email, Instant createdAt,
        long residences, long units, long residents, long agents, long openReports) {}
