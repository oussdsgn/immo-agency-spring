package com.immoagency.service;

/** Création des comptes de test configurés dans application.yml. */
public interface TestAccountService {

    /** Crée les comptes manquants et remet le rôle et le mot de passe des comptes existants. */
    void seed();
}
