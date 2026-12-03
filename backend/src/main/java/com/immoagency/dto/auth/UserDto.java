package com.immoagency.dto.auth;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Compte exposé au client (jamais le mot de passe). */
public record UserDto(UUID id, String email, String fullName, String phone, Role role, Instant createdAt, UUID agencyId, String agencyName, boolean agencyActive) {}
