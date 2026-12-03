package com.immoagency.dto.admin;

import java.util.UUID;

/** Agence d’un compte agence ; null pour le détacher. */
public record AgencyAssignRequest(UUID agencyId) {}
