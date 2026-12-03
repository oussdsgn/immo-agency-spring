package com.immoagency.dto.agency;

import com.immoagency.dto.resident.*;
import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Création ou modification d’une résidence. */
public record ResidenceRequest(@NotBlank @Size(min = 2, max = 120) String name, @Size(max = 200) String address, @Size(max = 80) String city, @Size(max = 120) String managerName, @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String phone, @Email @Size(max = 254) String email, @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String emergencyPhone, @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String guardPhone, @Size(max = 6) Set<@Pattern(regexp = "^(elevator|parking|concierge|garden|pool|security)$") String> amenities, @Pattern(regexp = "^(sand|terracotta|stone|olive|sky)$") String palette, @Pattern(regexp = "^(tower|block|villa|terrace)$") String style, @Min(1) @Max(60) Integer floors, @Pattern(regexp = "^((block|tower|villa|terrace)-[1-5]|custom-[0-9]{1,12})$") String photo, UUID agencyId, @Size(max = 3000000) String photoData) {}
