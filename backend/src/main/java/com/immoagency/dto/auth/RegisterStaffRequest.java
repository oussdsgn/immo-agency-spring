package com.immoagency.dto.auth;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Demande d’accès à l’espace agence (validée ensuite par un administrateur). */
public record RegisterStaffRequest(@NotBlank @Size(max = 120) String fullName, @NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(min = 8, max = 128) String password, java.util.UUID agencyId) {}
