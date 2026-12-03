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

/** Changement de rôle (administrateur). */
/** Nouveau rôle d’un compte agence ; agencyId rattache aussi le compte à une agence (obligatoire pour un agent sans agence). */
public record RoleChangeRequest(@NotNull Role role, java.util.UUID agencyId) {}
