package com.immoagency.config;

import com.immoagency.entity.enums.Occupancy;
import com.immoagency.entity.enums.Role;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Comptes de test déclarés dans application.yml (app.test-accounts), un par rôle.
 * Ils sont créés ou remis à jour (rôle et mot de passe) à chaque démarrage de l’API.
 */
@ConfigurationProperties(prefix = "app.test-accounts")
public record TestAccountsProperties(boolean enabled, boolean loadDemoData, List<Account> accounts) {

    public TestAccountsProperties {
        accounts = accounts == null ? List.of() : List.copyOf(accounts);
    }

    /** unitCode et occupancy ne servent qu’au rôle RESIDENT (logement rattaché au compte). */
    public record Account(Role role, String fullName, String email, String password, String unitCode, Occupancy occupancy, String agency) {}
}
