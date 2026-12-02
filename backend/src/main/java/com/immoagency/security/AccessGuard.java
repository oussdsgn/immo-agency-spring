package com.immoagency.security;

import com.immoagency.entity.Report;
import com.immoagency.exception.ApiException;
import com.immoagency.repository.MembershipRepository;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Vérification d’accès aux données : un résident n’accède qu’aux logements auxquels
 * il est rattaché (et à leurs signalements), l’équipe agence à tout.
 * Une ressource non autorisée répond « introuvable », pour ne pas révéler son existence.
 */
@Component
public class AccessGuard {

    private final MembershipRepository memberships;

    public AccessGuard(MembershipRepository memberships) {
        this.memberships = memberships;
    }

    public boolean isMember(UUID userId, UUID unitId) {
        return memberships.existsByUserIdAndUnitId(userId, unitId);
    }

    public void requireMember(AuthenticatedUser user, UUID unitId) {
        if (!isMember(user.id(), unitId)) {
            throw ApiException.notFound("Logement");
        }
    }

    /** Lecture d’un signalement : occupants du logement, ou agence. */
    public void requireReportAccess(AuthenticatedUser user, Report report) {
        if (!user.isStaff() && !isMember(user.id(), report.getUnit().getId())) {
            throw ApiException.notFound("Signalement");
        }
    }

    /** Action d’un résident sur un signalement : uniquement les occupants du logement. */
    public void requireResidentOf(AuthenticatedUser user, Report report) {
        if (!isMember(user.id(), report.getUnit().getId())) {
            throw ApiException.notFound("Signalement");
        }
    }

    public void requireStaff(AuthenticatedUser user) {
        if (!user.isStaff()) {
            throw ApiException.forbidden();
        }
    }
}
