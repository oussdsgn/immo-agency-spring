package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Demande d’information sur un bien. */
public record InterestRequestRequest(@NotNull UUID listingId, @NotBlank @Size(min = 2, max = 120) String name, @NotBlank @Size(min = 8) @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String phone, @Email @Size(max = 254) String email, @Size(max = 800) String message, @NotNull ContactPreference preferredContact) {}
