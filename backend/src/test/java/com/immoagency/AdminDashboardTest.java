package com.immoagency;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class AdminDashboardTest extends IntegrationTest {

    @Test
    @DisplayName("l’espace /api/admin est réservé à l’administrateur ; l’agent garde l’espace agence")
    void adminAreaIsSeparate() throws Exception {
        Session admin = admin();
        Session agent = agent(admin, "agent@example.com");
        Session amine = resident("amine@example.com", "BAHIA12A");

        for (Session s : new Session[] {agent, amine}) {
            assertThat(status(get("/api/admin/stats"), s, null)).isEqualTo(403);
            assertThat(status(get("/api/admin/accounts"), s, null)).isEqualTo(403);
            assertThat(status(post("/api/admin/residences"), s, "{\"name\":\"Pirate\"}")).isEqualTo(403);
            assertThat(status(post("/api/admin/demo-data"), s, null)).isEqualTo(403);
        }
        // L’agent consulte toujours les résidences et les signalements…
        assertThat(status(get("/api/agency/residences"), agent, null)).isEqualTo(200);
        assertThat(status(get("/api/agency/reports"), agent, null)).isEqualTo(200);
        // … et l’administrateur a accès aux deux espaces.
        assertThat(status(get("/api/agency/reports"), admin, null)).isEqualTo(200);
        assertThat(status(get("/api/admin/stats"), admin, null)).isEqualTo(200);
        // Les anciennes routes d’écriture côté agence n’existent plus.
        assertThat(status(post("/api/agency/residences"), admin, "{\"name\":\"X\"}")).isIn(404, 405);
    }

    @Test
    @DisplayName("chiffres clés et liste des comptes")
    void statsAndAccounts() throws Exception {
        Session admin = admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        newReport(amine, firstUnit(amine), null, null);

        JsonNode stats = ok(get("/api/admin/stats"), admin, null);
        assertThat(stats.at("/accounts/ADMIN").asLong()).isEqualTo(1);
        assertThat(stats.at("/accounts/RESIDENT").asLong()).isEqualTo(1);
        assertThat(stats.get("residences").asLong()).isEqualTo(2);
        assertThat(stats.get("occupiedUnits").asLong()).isEqualTo(1);
        assertThat(stats.at("/reports/SUBMITTED").asLong()).isEqualTo(1);

        JsonNode accounts = ok(get("/api/admin/accounts"), admin, null);
        assertThat(accounts).hasSize(2);
        JsonNode res = accounts.findParents("email").stream().filter(a -> a.get("email").asText().equals("amine@example.com")).findFirst().orElseThrow();
        assertThat(res.get("units").asLong()).isEqualTo(1);
        assertThat(res.get("reports").asLong()).isEqualTo(1);
        assertThat(res.has("passwordHash")).isFalse();
    }

    @Test
    @DisplayName("supprimer un résident supprime aussi ses signalements ; jamais son propre compte")
    void deleteAccount() throws Exception {
        Session admin = admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        newReport(amine, firstUnit(amine), null, null);

        assertThat(code(delete("/api/admin/accounts/" + admin.id()), admin, null)).isEqualTo("not_allowed");
        assertThat(status(delete("/api/admin/accounts/" + amine.id()), admin, null)).isEqualTo(204);
        assertThat(jdbc.queryForObject("select count(*) from reports", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from memberships", Integer.class)).isZero();
        assertThat(status(get("/api/me/properties"), amine, null)).isEqualTo(401);
        assertThat(status(delete("/api/admin/accounts/" + UUID.randomUUID()), admin, null)).isEqualTo(404);
    }
}
