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

/** Nouveau technicien. */
public record TechnicianRequest(@NotBlank @Size(min = 2, max = 120) String name, @NotNull ReportCategory trade, @Size(max = 30) @Pattern(regexp = "^[+0-9 ().-]*$", message = "numéro de téléphone invalide") String phone, @Size(max = 120) String company, UUID agencyId) {}
