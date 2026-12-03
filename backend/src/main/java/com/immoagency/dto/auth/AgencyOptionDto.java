package com.immoagency.dto.auth;

import java.util.UUID;

/** Agence proposée dans la demande d’accès d’un agent (nom et ville seulement). */
public record AgencyOptionDto(UUID id, String name, String city) {}
