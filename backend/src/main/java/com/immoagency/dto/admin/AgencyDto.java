package com.immoagency.dto.admin;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * Fiche client d’une agence : coordonnées, identité légale, interlocuteur, contrat, statut
 * (active ou suspendue), images (version = horodatage, null sans image) et chiffres clés.
 */
public record AgencyDto(UUID id, String name, String city, String phone, String email, String address, String website, Instant createdAt,
        String legalName, String legalForm, String rcNumber, String nif, String nis, String taxArticle, String legalRepName, String legalRepTitle,
        String contactName, String contactPhone, String contactEmail,
        String contractNumber, String contractPlan, LocalDate contractStart, LocalDate contractEnd, boolean contractAutoRenew,
        BigDecimal monthlyFee, String billingEmail, String notes,
        Long logoVersion, Long coverVersion,
        boolean active, Instant suspendedAt, String suspensionReason,
        long residences, long units, long residents, long agents, long openReports, long documents) {}
