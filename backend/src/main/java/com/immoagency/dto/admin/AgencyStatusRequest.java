package com.immoagency.dto.admin;

import jakarta.validation.constraints.Size;

/** Activation ou suspension d’une agence ; le motif est obligatoire pour suspendre. */
public record AgencyStatusRequest(boolean active, @Size(max = 500) String reason) {}
