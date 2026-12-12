package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Authentification, mots de passe, jetons et rôles. */
class SecurityTest extends IntegrationTest {

    @Test
    @DisplayName("les mots de passe sont stockés hachés en BCrypt, jamais en clair")
    void passwordsAreHashed() throws Exception {
        resident("karima@example.com", null);
        String stored = jdbc.queryForObject("select password_hash from users where email = 'karima@example.com'", String.class);
        assertThat(stored).startsWith("$2a$10$").doesNotContain("Test-password-123");
    }

    @Test
    @DisplayName("un ancien hachage de coût 12 reste valide et passe au coût 10 à la connexion")
    void legacyHashIsUpgradedOnLogin() throws Exception {
        resident("legacy@example.com", null);
        String legacy = new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(12).encode("Test-password-123");
        jdbc.update("update users set password_hash = ? where email = 'legacy@example.com'", legacy);
        String right = "{\"email\":\"legacy@example.com\",\"password\":\"Test-password-123\"}";
        assertThat(status(post("/api/auth/login"), null, right)).isEqualTo(200);
        String stored = jdbc.queryForObject("select password_hash from users where email = 'legacy@example.com'", String.class);
        assertThat(stored).startsWith("$2a$10$");
        assertThat(status(post("/api/auth/login"), null, right)).isEqualTo(200);
    }

    @Test
    @DisplayName("mauvais mot de passe et e-mail inconnu donnent la même erreur")
    void sameErrorForUnknownEmail() throws Exception {
        resident("karima@example.com", null);
        String wrong = "{\"email\":\"karima@example.com\",\"password\":\"Wrong-password-1\"}";
        String unknown = "{\"email\":\"nobody@example.com\",\"password\":\"Wrong-password-1\"}";
        assertThat(status(post("/api/auth/login"), null, wrong)).isEqualTo(401);
        assertThat(code(post("/api/auth/login"), null, wrong)).isEqualTo("invalid_credentials");
        assertThat(code(post("/api/auth/login"), null, unknown)).isEqualTo("invalid_credentials");
    }

    @Test
    @DisplayName("au-delà de 5 échecs, la connexion est bloquée temporairement (force brute)")
    void bruteForceIsThrottled() throws Exception {
        resident("brute@example.com", null);
        String wrong = "{\"email\":\"brute@example.com\",\"password\":\"Wrong-password-1\"}";
        for (int i = 0; i < 5; i++) {
            assertThat(status(post("/api/auth/login"), null, wrong)).isEqualTo(401);
        }
        String right = "{\"email\":\"brute@example.com\",\"password\":\"Test-password-123\"}";
        assertThat(status(post("/api/auth/login"), null, right)).isEqualTo(429);
    }

    @Test
    @DisplayName("un jeton absent, modifié ou forgé est refusé")
    void tamperedTokensAreRejected() throws Exception {
        Session s = resident("karima@example.com", null);
        assertThat(status(get("/api/me/properties"), null, null)).isEqualTo(401);
        String[] parts = s.token().split("\\.");
        String forgedPayload = java.util.Base64.getUrlEncoder().withoutPadding()
                .encodeToString(("{\"iss\":\"immo-agency\",\"sub\":\"" + java.util.UUID.randomUUID() + "\"}").getBytes());
        assertThat(status(get("/api/me/properties"), new Session(parts[0] + "." + forgedPayload + "." + parts[2], s.id()), null)).isEqualTo(401);
        assertThat(status(get("/api/me/properties"), new Session("eyJhbGciOiJub25lIn0." + forgedPayload + ".", s.id()), null)).isEqualTo(401);
    }

    @Test
    @DisplayName("un résident ou une demande d’accès en attente n’accèdent pas à l’espace agence")
    void agencyIsStaffOnly() throws Exception {
        admin();
        Session resident = resident("karima@example.com", "BAHIA12A");
        Session pending = session(ok(post("/api/auth/register-staff"), null,
                "{\"fullName\":\"Pat\",\"email\":\"pat@example.com\",\"password\":\"Test-password-123\"}"));
        assertThat(status(get("/api/agency/reports"), resident, null)).isEqualTo(403);
        assertThat(status(get("/api/agency/reports"), pending, null)).isEqualTo(403);
    }

    @Test
    @DisplayName("le premier administrateur ne se désigne qu’une fois ; ensuite seul un admin change les rôles")
    void bootstrapOnlyOnce() throws Exception {
        Session admin = admin();
        Session pending = session(ok(post("/api/auth/register-staff"), null,
                "{\"fullName\":\"Pat\",\"email\":\"pat@example.com\",\"password\":\"Test-password-123\"}"));
        assertThat(ok(post("/api/auth/bootstrap-admin"), pending, null).get("promoted").asBoolean()).isFalse();
        Session agent = agent(admin, "agent@example.com");
        assertThat(status(patch("/api/admin/accounts/" + pending.id() + "/role"), agent, "{\"role\":\"ADMIN\"}")).isEqualTo(403);
        assertThat(status(patch("/api/admin/accounts/" + admin.id() + "/role"), admin, "{\"role\":\"AGENT\"}")).isEqualTo(400);
    }

    @Test
    @DisplayName("un résident ne peut pas être promu agent")
    void residentsCannotBecomeStaff() throws Exception {
        Session admin = admin();
        Session resident = resident("karima@example.com", null);
        assertThat(status(patch("/api/admin/accounts/" + resident.id() + "/role"), admin, "{\"role\":\"AGENT\"}")).isEqualTo(404);
    }

    @Test
    @DisplayName("un rôle retiré prend effet immédiatement, même avec un jeton encore valide")
    void revokedRoleTakesEffectImmediately() throws Exception {
        Session admin = admin();
        Session agent = agent(admin, "agent@example.com");
        assertThat(status(get("/api/agency/reports"), agent, null)).isEqualTo(200);
        ok(patch("/api/admin/accounts/" + agent.id() + "/role"), admin, "{\"role\":\"PENDING_STAFF\"}");
        assertThat(status(get("/api/agency/reports"), agent, null)).isEqualTo(403);
    }

    @Test
    @DisplayName("l’API renvoie des en-têtes de sécurité (CSP, anti-iframe, no-sniff)")
    void securityHeaders() throws Exception {
        var res = call(get("/api/listings"), null, null).getResponse();
        assertThat(res.getHeader("Content-Security-Policy")).contains("default-src 'none'");
        assertThat(res.getHeader("X-Frame-Options")).isEqualTo("DENY");
        assertThat(res.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
    }

    @Test
    @DisplayName("mot de passe oublié : le lien fonctionne une seule fois")
    void passwordResetIsSingleUse() throws Exception {
        resident("karima@example.com", null);
        ok(post("/api/auth/password-reset/request"), null, "{\"email\":\"karima@example.com\"}");
        // Le jeton n’est stocké qu’haché : on en crée un connu pour le test.
        String token = "known-test-token";
        String sha = java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(token.getBytes()));
        jdbc.update("update password_reset_tokens set token_hash = ?", sha);
        String body = "{\"token\":\"" + token + "\",\"password\":\"New-password-456\"}";
        assertThat(status(post("/api/auth/password-reset/confirm"), null, body)).isEqualTo(204);
        assertThat(status(post("/api/auth/password-reset/confirm"), null, body)).isEqualTo(400);
        assertThat(status(post("/api/auth/login"), null, "{\"email\":\"karima@example.com\",\"password\":\"New-password-456\"}")).isEqualTo(200);
    }
}
