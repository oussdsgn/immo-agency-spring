package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Mise à jour du profil. */
public record ProfileUpdateRequest(@NotBlank @Size(max = 120) String fullName, @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String phone) {}
