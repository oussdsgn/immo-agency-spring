package com.immoagency.security;

import com.immoagency.entity.Agency;
import com.immoagency.entity.Residence;
import com.immoagency.entity.enums.Role;
import com.immoagency.exception.ApiException;
import com.immoagency.repository.AgencyRepository;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Cloisonnement entre agences. Un agent ne voit et ne modifie que les données de son agence
 * (résidences, signalements, techniciens, annonces, biens, demandes) ; l’administrateur voit tout.
 * Une donnée d’une autre agence répond « introuvable », pour ne pas révéler son existence.
 */
@Component
public class AgencyScope {

    private final AgencyRepository agencies;

    public AgencyScope(AgencyRepository agencies) {
        this.agencies = agencies;
    }

    /**
     * Agence pour une création : celle de l’agent ; pour l’administrateur, celle demandée
     * (ou la seule agence existante s’il n’en a pas précisé).
     */
    public Agency target(UUID requested) {
        UUID mine = current();
        if (mine != null) {
            return agencies.getReferenceById(mine);
        }
        if (requested != null) {
            return agencies.findById(requested).orElseThrow(() -> ApiException.notFound("Agence"));
        }
        java.util.List<Agency> all = agencies.findAll();
        if (all.size() != 1) {
            throw ApiException.badRequest("agency_required", "Choisissez l’agence concernée");
        }
        return all.getFirst();
    }

    /** Agence de l’agent connecté ; null pour l’administrateur (toutes les agences). */
    public UUID current() {
        AuthenticatedUser me = CurrentUser.get();
        if (me.role() == Role.ADMIN) {
            return null;
        }
        if (me.agencyId() == null) {
            throw new ApiException(HttpStatus.FORBIDDEN, "no_agency", "Votre compte n’est rattaché à aucune agence");
        }
        return me.agencyId();
    }

    public boolean isAdmin() {
        return CurrentUser.get().role() == Role.ADMIN;
    }

    public boolean allows(UUID agencyId) {
        UUID mine = current();
        return mine == null || mine.equals(agencyId);
    }

    public boolean allows(Agency agency) {
        return agency != null && allows(agency.getId());
    }

    /** Vérifie l’accès ; sinon « introuvable » avec le nom de la ressource. */
    public void require(Agency agency, String what) {
        if (!allows(agency)) {
            throw ApiException.notFound(what);
        }
    }

    public void require(Residence residence, String what) {
        require(residence.getAgency(), what);
    }
}
