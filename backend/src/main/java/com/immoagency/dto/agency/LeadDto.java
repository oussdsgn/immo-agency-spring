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

/** Demande d’achat ou de location reçue. */
public record LeadDto(UUID id, UUID listingId, String listingTitle, String listingCity, String name, String phone, String email, String message, ContactPreference preferredContact, boolean handled, Instant at, String agencyName) {}
