package com.immoagency.entity.enums;

/** Rôle d’un compte. PENDING_STAFF = demande d’accès agence en attente de validation. */
public enum Role { RESIDENT, PENDING_STAFF, AGENT, ADMIN;

    public boolean isStaff() {
        return this == AGENT || this == ADMIN;
    }
}
