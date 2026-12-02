package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Contacts de la résidence affichés au résident. */
public record ResidenceContactDto(String phone, String email, String manager, String emergencyPhone, String guardPhone) {}
