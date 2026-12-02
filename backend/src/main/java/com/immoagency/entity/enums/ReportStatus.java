package com.immoagency.entity.enums;

import java.util.List;
import java.util.Map;

/**
 * Statuts d’un signalement et transitions autorisées pour l’agence.
 * C’est la seule source de vérité du circuit : le service refuse toute autre transition.
 */
public enum ReportStatus {
    SUBMITTED, UNDER_REVIEW, IN_PROGRESS, AWAITING_RESIDENT, RESOLVED, CLOSED, REJECTED;

    private static final Map<ReportStatus, List<ReportStatus>> AGENCY_TRANSITIONS = Map.of(
            SUBMITTED, List.of(UNDER_REVIEW, IN_PROGRESS, REJECTED),
            UNDER_REVIEW, List.of(IN_PROGRESS, AWAITING_RESIDENT, REJECTED),
            IN_PROGRESS, List.of(RESOLVED, AWAITING_RESIDENT),
            AWAITING_RESIDENT, List.of(IN_PROGRESS, CLOSED),
            RESOLVED, List.of(CLOSED, IN_PROGRESS),
            CLOSED, List.of(),
            REJECTED, List.of());

    public boolean agencyCanMoveTo(ReportStatus next) {
        return AGENCY_TRANSITIONS.get(this).contains(next);
    }

    public List<ReportStatus> agencyTransitions() {
        return AGENCY_TRANSITIONS.get(this);
    }

    public boolean isOpen() {
        return this == SUBMITTED || this == UNDER_REVIEW || this == IN_PROGRESS || this == AWAITING_RESIDENT;
    }
}
