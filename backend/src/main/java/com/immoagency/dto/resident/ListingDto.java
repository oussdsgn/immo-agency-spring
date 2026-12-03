package com.immoagency.dto.resident;

import com.immoagency.entity.enums.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Bien proposé à l’achat ou à la location. */
public record ListingDto(UUID id, String titleFr, String titleAr, String descriptionFr, String descriptionAr, ListingKind kind, ListingTransaction transaction, String city, String district, BigDecimal areaSqm, Integer rooms, Integer bedrooms, BigDecimal price, Set<String> features, String palette, String style, int floors, String photo, String agencyName) {}
