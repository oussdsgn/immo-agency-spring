package com.immoagency.security;

import com.immoagency.entity.enums.Role;
import java.util.UUID;

/**
 * Utilisateur authentifié pour la requête en cours (rôle et agence relus en base à chaque requête).
 * agencySuspended : l’agence de l’agent est suspendue par l’administrateur.
 */
public record AuthenticatedUser(UUID id, String email, String fullName, Role role, UUID agencyId, boolean agencySuspended) {

    public boolean isStaff() {
        return role.isStaff();
    }
}
