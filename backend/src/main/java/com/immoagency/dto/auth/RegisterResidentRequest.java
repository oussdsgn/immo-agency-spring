package com.immoagency.dto.auth;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Création d’un compte résident, avec le code logement remis par l’agence (facultatif). */
public record RegisterResidentRequest(@NotBlank @Size(max = 120) String fullName, @NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(min = 8, max = 128) String password, @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String phone, @Pattern(regexp = "^[A-Za-z0-9]{8}$", message = "le code logement fait 8 caractères") String unitCode, Occupancy occupancy) {}
