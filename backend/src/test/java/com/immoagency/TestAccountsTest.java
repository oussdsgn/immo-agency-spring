package com.immoagency;

import com.fasterxml.jackson.databind.JsonNode;
import com.immoagency.service.TestAccountService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

class TestAccountsTest extends IntegrationTest {

    @Autowired
    TestAccountService testAccounts;

    private JsonNode login(String email, String password) throws Exception {
        return ok(post("/api/auth/login"), null, "{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}");
    }

    @Test
    @DisplayName("un compte de test par rôle, utilisable tout de suite, et sans doublon au redémarrage")
    void oneAccountPerRole() throws Exception {
        testAccounts.seed();
        testAccounts.seed(); // second démarrage : rien n’est dupliqué

        assertThat(login("admin@immo-agency.test", "Admin-Test-2026").at("/user/role").asText()).isEqualTo("ADMIN");
        JsonNode agent = login("agent@immo-agency.test", "Agent-Test-2026");
        assertThat(agent.at("/user/role").asText()).isEqualTo("AGENT");
        assertThat(agent.at("/user/agencyName").asText()).isEqualTo("Agence Horizon");
        JsonNode ouest = login("agent.ouest@immo-agency.test", "Agent-Ouest-2026");
        assertThat(ouest.at("/user/agencyName").asText()).isEqualTo("Immobilière de l’Ouest");
        assertThat(login("attente@immo-agency.test", "Attente-Test-2026").at("/user/role").asText()).isEqualTo("PENDING_STAFF");
        JsonNode resident = login("resident@immo-agency.test", "Resident-Test-2026");
        assertThat(resident.at("/user/role").asText()).isEqualTo("RESIDENT");

        Session r = session(resident);
        JsonNode properties = ok(get("/api/me/properties"), r, null);
        assertThat(properties).hasSize(1);
        assertThat(jdbc.queryForObject("select count(*) from users", Integer.class)).isEqualTo(5);
    }

    @Test
    @DisplayName("le redémarrage rétablit le rôle et le mot de passe d’un compte de test modifié")
    void seedRestoresRoleAndPassword() throws Exception {
        testAccounts.seed();
        jdbc.update("update users set role = 'RESIDENT', password_hash = 'x' where email = 'agent@immo-agency.test'");
        testAccounts.seed();
        assertThat(login("agent@immo-agency.test", "Agent-Test-2026").at("/user/role").asText()).isEqualTo("AGENT");
    }
}
