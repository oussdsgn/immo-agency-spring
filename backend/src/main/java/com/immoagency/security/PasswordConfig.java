package com.immoagency.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Hachage des mots de passe : BCrypt (sel aléatoire intégré). Aucun mot de passe n’est stocké en clair.
 * Coût 10, le minimum recommandé par l’OWASP : sur l’hébergement gratuit (fraction de processeur), le coût 12
 * prenait environ 2 s par connexion. Les tentatives sont par ailleurs limitées (LoginAttemptGuard).
 * Les anciens hachages de coût plus élevé restent valides et sont recalculés à la connexion suivante.
 */
@Configuration
public class PasswordConfig {

    public static final int BCRYPT_COST = 10;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(BCRYPT_COST);
    }
}
