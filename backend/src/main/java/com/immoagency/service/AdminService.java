package com.immoagency.service;

import com.immoagency.dto.admin.AccountDto;
import com.immoagency.dto.admin.AdminStatsDto;
import com.immoagency.entity.enums.Role;
import java.util.List;
import java.util.UUID;

/** Tableau de bord administrateur : comptes, rôles et chiffres clés. */
public interface AdminService {

    AdminStatsDto stats();

    List<AccountDto> accounts();

    /** Rôles de l’équipe uniquement (en attente, agent, administrateur) ; jamais son propre rôle. */
    AccountDto changeRole(UUID userId, Role role, UUID agencyId);

    /** Rattache un agent (ou une demande d’accès) à une agence. */
    AccountDto assignAgency(UUID userId, UUID agencyId);

    /** Supprime un compte et, pour un résident, ses signalements ; jamais son propre compte. */
    void deleteAccount(UUID userId);
}
