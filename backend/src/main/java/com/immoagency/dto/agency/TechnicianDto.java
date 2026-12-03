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

/** Technicien. */
public record TechnicianDto(UUID id, String name, String trade, String phone, String company, boolean active, UUID agencyId, String agencyName) {}
