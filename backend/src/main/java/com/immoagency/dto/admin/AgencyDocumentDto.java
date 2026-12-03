package com.immoagency.dto.admin;

import java.time.Instant;
import java.util.UUID;

/** Pièce du dossier client (sans son contenu). category : CONTRACT, AMENDMENT, LEGAL, INVOICE ou OTHER. */
public record AgencyDocumentDto(UUID id, String name, String category, String contentType, int sizeBytes, Instant uploadedAt, String uploadedBy) {}
