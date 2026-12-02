package com.immoagency.mapper;

import java.time.Instant;
import java.time.ZoneId;

/** Référence lisible d’un signalement : SR-AAAA-NNNN (numéro séquentiel, année de création à Alger). */
public final class ReportReference {

    private static final ZoneId ALGIERS = ZoneId.of("Africa/Algiers");

    private ReportReference() {}

    public static String of(long number, Instant createdAt) {
        int year = createdAt.atZone(ALGIERS).getYear();
        return "SR-%d-%04d".formatted(year, number);
    }
}
