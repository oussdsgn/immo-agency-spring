package com.immoagency.dto.admin;

import jakarta.validation.constraints.*;

/** Création ou modification d’une agence. */
public record AgencyRequest(@NotBlank @Size(min = 2, max = 120) String name, @Size(max = 80) String city,
        @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String phone,
        @Email @Size(max = 254) String email) {}
