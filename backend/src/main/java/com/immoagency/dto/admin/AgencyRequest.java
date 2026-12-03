package com.immoagency.dto.admin;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Création ou modification d’une agence (fiche client complète). Les champs facultatifs vides
 * sont effacés. logoData / coverData : nouvelle image en data URL ; removeLogo / removeCover
 * : retirer l’image actuelle.
 */
public record AgencyRequest(
        @NotBlank @Size(min = 2, max = 120) String name,
        @Size(max = 80) String city,
        @Size(max = 30) @Pattern(regexp = PHONE, message = "numéro de téléphone invalide") String phone,
        @Email @Size(max = 254) String email,
        @Size(max = 300) String address,
        @Size(max = 200) @Pattern(regexp = "^(https?://)?[\\w.-]+\\.[a-zA-Z]{2,}(/\\S*)?$|^$", message = "site web invalide") String website,
        // Identité légale
        @Size(max = 200) String legalName,
        @Size(max = 40) String legalForm,
        @Size(max = 40) @Pattern(regexp = IDENT, message = "numéro invalide") String rcNumber,
        @Size(max = 40) @Pattern(regexp = IDENT, message = "numéro invalide") String nif,
        @Size(max = 40) @Pattern(regexp = IDENT, message = "numéro invalide") String nis,
        @Size(max = 40) @Pattern(regexp = IDENT, message = "numéro invalide") String taxArticle,
        @Size(max = 120) String legalRepName,
        @Size(max = 80) String legalRepTitle,
        // Interlocuteur
        @Size(max = 120) String contactName,
        @Size(max = 30) @Pattern(regexp = PHONE, message = "numéro de téléphone invalide") String contactPhone,
        @Email @Size(max = 254) String contactEmail,
        // Contrat
        @Size(max = 60) String contractNumber,
        @Size(max = 60) String contractPlan,
        LocalDate contractStart,
        LocalDate contractEnd,
        Boolean contractAutoRenew,
        @DecimalMin(value = "0", message = "montant invalide") @Digits(integer = 10, fraction = 2, message = "montant invalide") BigDecimal monthlyFee,
        @Email @Size(max = 254) String billingEmail,
        @Size(max = 2000) String notes,
        // Images
        @Size(max = 3_000_000) String logoData,
        @Size(max = 3_000_000) String coverData,
        Boolean removeLogo,
        Boolean removeCover) {

    public static final String PHONE = "^[+0-9 ().-]*$";
    public static final String IDENT = "^[\\p{L}0-9 /._-]*$";

    /** Fiche minimale (nom, ville, téléphone, e-mail). */
    public static AgencyRequest basic(String name, String city, String phone, String email) {
        return new AgencyRequest(name, city, phone, email, null, null, null, null, null, null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null, null, null, null, null, null);
    }
}
