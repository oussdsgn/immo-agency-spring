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
    AccountDto changeRole(UUID userId, Role role);

    /** Supprime un compte et, pour un résident, ses signalements ; jamais son propre compte. */
    void deleteAccount(UUID userId);
}
