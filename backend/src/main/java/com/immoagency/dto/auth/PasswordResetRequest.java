package com.immoagency.dto.auth;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Demande de lien de réinitialisation. */
public record PasswordResetRequest(@NotBlank @Email @Size(max = 254) String email) {}
