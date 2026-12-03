package com.immoagency.service.impl;

import com.immoagency.entity.Agency;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Fiches clients fictives des agences de démonstration : identité légale, interlocuteur et
 * contrat. Les échéances sont relatives à aujourd’hui pour montrer chaque état (contrat en cours,
 * bientôt échu, échu). Ne remplace jamais une fiche déjà renseignée.
 */
final class DemoAgencyProfiles {

    private DemoAgencyProfiles() {}

    static void fill(Agency a) {
        if (a.getLegalName() != null || a.getContractNumber() != null) {
            return;
        }
        LocalDate today = LocalDate.now();
        switch (a.getName()) {
            case "Agence Horizon" -> set(a, "12 boulevard Mohamed V, Alger Centre", "www.horizon-immo.example", "SARL Horizon Immobilier", "SARL",
                    "16/00-0987654B19", "001916098765432", "001916010203040", "16012345678", "Nadia Bensalem", "Gérante",
                    "Yacine Merabet", "+213 550 12 34 56", "yacine.merabet@horizon.example.com",
                    "IMMO-2025-001", "Premium", today.minusMonths(11).withDayOfMonth(1), today.minusMonths(11).withDayOfMonth(1).plusYears(2).minusDays(1),
                    true, "45000", "comptabilite@horizon.example.com");
            case "Immobilière de l’Ouest" -> set(a, "5 rue Larbi Ben M’hidi, Oran", "www.immo-ouest.example", "EURL Immobilière de l’Ouest", "EURL",
                    "31/00-0456789B20", "002031045678901", "002031020304050", "31045678901", "Karim Bouzid", "Gérant",
                    "Samia Hadjadj", "+213 661 45 67 89", "samia.hadjadj@ouest.example.com",
                    "IMMO-2025-004", "Standard", today.plusDays(25).minusYears(1).plusDays(1), today.plusDays(25),
                    false, "28000", "factures@ouest.example.com");
            case "Est Gestion" -> set(a, "Cité Daksi, bloc 7, Constantine", null, "SPA Est Gestion Immobilière", "SPA",
                    "25/00-0234567B18", "001825023456789", "001825030405060", "25023456789", "Mourad Kaci", "Directeur général",
                    "Lina Ferhat", "+213 770 98 76 54", "lina.ferhat@estgestion.example.com",
                    "IMMO-2024-012", "Essentiel", today.minusDays(3).minusYears(2).plusDays(1), today.minusDays(3),
                    false, "18000", null);
            default -> { }
        }
    }

    private static void set(Agency a, String address, String website, String legalName, String legalForm, String rc, String nif, String nis,
            String article, String rep, String repTitle, String contact, String contactPhone, String contactEmail, String contractNumber, String plan,
            LocalDate start, LocalDate end, boolean autoRenew, String fee, String billing) {
        a.setAddress(address);
        a.setWebsite(website);
        a.setLegalName(legalName);
        a.setLegalForm(legalForm);
        a.setRcNumber(rc);
        a.setNif(nif);
        a.setNis(nis);
        a.setTaxArticle(article);
        a.setLegalRepName(rep);
        a.setLegalRepTitle(repTitle);
        a.setContactName(contact);
        a.setContactPhone(contactPhone);
        a.setContactEmail(contactEmail);
        a.setContractNumber(contractNumber);
        a.setContractPlan(plan);
        a.setContractStart(start);
        a.setContractEnd(end);
        a.setContractAutoRenew(autoRenew);
        a.setMonthlyFee(new BigDecimal(fee));
        a.setBillingEmail(billing);
    }
}
