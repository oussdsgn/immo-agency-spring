package com.immoagency.dto.admin;

import com.immoagency.entity.enums.Role;
import java.time.Instant;
import java.util.UUID;

/** Compte utilisateur vu par l’administrateur (jamais le mot de passe). */
public record AccountDto(UUID id, String fullName, String email, String phone, Role role, Instant createdAt, long units, long reports, UUID agencyId, String agencyName, boolean invited) {}
