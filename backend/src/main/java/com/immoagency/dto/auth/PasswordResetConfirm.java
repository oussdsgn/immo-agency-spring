package com.immoagency.dto.auth;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Nouveau mot de passe avec le jeton reçu par e-mail. */
public record PasswordResetConfirm(@NotBlank @Size(max = 100) String token, @NotBlank @Size(min = 8, max = 128) String password) {}
