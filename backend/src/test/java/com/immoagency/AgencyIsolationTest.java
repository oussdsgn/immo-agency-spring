package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Plusieurs agences : chaque agent ne gère que les résidences, signalements, techniciens,
 * annonces et demandes de son agence. Démo : El Bahia → Agence Horizon, Les Jardins d’Oran →
 * Immobilière de l’Ouest.
 */
class AgencyIsolationTest extends IntegrationTest {

    private static final String OUEST = "Immobilière de l’Ouest";

    @Test
    @DisplayName("un agent d’une autre agence ne voit ni ne traite les signalements de la résidence")
    void reportsStayInTheirAgency() throws Exception {
        Session admin = admin();
        Session horizon = agent(admin, "horizon@example.com");
        Session ouest = agent(admin, "ouest@example.com", OUEST);
        Session amine = resident("amine@example.com", "BAHIA12A");
        String id = newReport(amine, firstUnit(amine), null, null).get("id").asText();

        assertThat(ok(get("/api/agency/reports"), horizon, null)).anyMatch(r -> r.get("id").asText().equals(id));
        assertThat(ok(get("/api/agency/reports"), ouest, null)).noneMatch(r -> r.get("id").asText().equals(id));
        assertThat(status(get("/api/agency/reports/" + id), ouest, null)).isEqualTo(404);
        assertThat(status(post("/api/agency/reports/" + id + "/messages"), ouest, "{\"body\":\"Bonjour\"}")).isEqualTo(404);
        assertThat(ok(get("/api/agency/reports/" + id), admin, null).at("/summary/id").asText()).isEqualTo(id);
    }

    @Test
    @DisplayName("résidences et techniciens sont propres à chaque agence")
    void residencesAndTechniciansAreScoped() throws Exception {
        Session admin = admin();
        Session ouest = agent(admin, "ouest@example.com", OUEST);
        JsonNode residences = ok(get("/api/agency/residences"), ouest, null);
        assertThat(residences).isNotEmpty().allMatch(r -> r.get("agencyName").asText().equals(OUEST));
        UUID bahia = jdbc.queryForObject("select id from residences where name like '%Bahia%'", UUID.class);
        assertThat(status(get("/api/agency/residences/" + bahia), ouest, null)).isEqualTo(404);
        assertThat(ok(get("/api/agency/residences"), admin, null)).hasSize(2);

        assertThat(ok(get("/api/agency/technicians"), ouest, null)).isNotEmpty()
                .allMatch(t -> t.get("agencyName").asText().equals(OUEST));
        JsonNode created = ok(post("/api/agency/technicians"), ouest, """
                {"name":"Karim Test","phone":"0550 00 00 00","trade":"PLUMBING"}
                """);
        assertThat(created.get("agencyName").asText()).isEqualTo(OUEST);
    }

    @Test
    @DisplayName("on ne peut pas missionner le technicien d’une autre agence")
    void cannotDispatchAnotherAgencysTechnician() throws Exception {
        Session admin = admin();
        Session horizon = agent(admin, "horizon@example.com");
        Session amine = resident("amine@example.com", "BAHIA12A");
        String id = newReport(amine, firstUnit(amine), null, null).get("id").asText();
        UUID foreign = jdbc.queryForObject("""
                select t.id from technicians t join agencies a on a.id = t.agency_id where a.name = ? limit 1
                """, UUID.class, OUEST);
        assertThat(status(post("/api/agency/reports/" + id + "/dispatch"), horizon,
                "{\"technicianId\":\"" + foreign + "\",\"scheduledAt\":\"2030-01-01T09:00:00Z\"}")).isEqualTo(404);
    }

    @Test
    @DisplayName("une annonce d’agence atteint ses résidents, pas ceux des autres agences")
    void agencyAnnouncementReachesOnlyItsResidents() throws Exception {
        Session admin = admin();
        Session ouest = agent(admin, "ouest@example.com", OUEST);
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session jade = resident("jade@example.com", "JARDIN4C");
        JsonNode published = ok(post("/api/agency/announcements"), ouest, """
                {"titleFr":"Coupure d’eau","titleAr":"انقطاع الماء","bodyFr":"Mardi matin, toutes nos résidences.","bodyAr":"صباح الثلاثاء","important":true}
                """);
        assertThat(published.get("agencyName").asText()).isEqualTo(OUEST);
        assertThat(published.get("recipients").asInt()).isEqualTo(1);
        assertThat(ok(get("/api/me/announcements"), jade, null)).anyMatch(a -> a.get("titleFr").asText().equals("Coupure d’eau"));
        assertThat(ok(get("/api/me/announcements"), amine, null)).noneMatch(a -> a.get("titleFr").asText().equals("Coupure d’eau"));
        Session horizon = agent(admin, "horizon@example.com");
        assertThat(ok(get("/api/agency/announcements"), horizon, null)).noneMatch(a -> a.get("titleFr").asText().equals("Coupure d’eau"));
        assertThat(status(delete("/api/agency/announcements/" + published.get("id").asText()), horizon, null)).isEqualTo(404);
    }

    @Test
    @DisplayName("l’administrateur crée des agences, valide un agent dans une agence, et ne supprime pas une agence occupée")
    void adminManagesAgencies() throws Exception {
        Session admin = admin();
        JsonNode list = ok(get("/api/admin/agencies"), admin, null);
        assertThat(list).hasSize(2);
        JsonNode created = ok(post("/api/admin/agencies"), admin, "{\"name\":\"Agence Test\",\"city\":\"Blida\"}");
        assertThat(code(post("/api/admin/agencies"), admin, "{\"name\":\"agence test\"}")).isEqualTo("duplicate");
        assertThat(ok(get("/api/auth/agencies"), null, null)).hasSize(3);

        Session staff = session(ok(post("/api/auth/register-staff"), null,
                "{\"fullName\":\"Sans Agence\",\"email\":\"sans@example.com\",\"password\":\"Test-password-123\"}"));
        assertThat(code(patch("/api/admin/accounts/" + staff.id() + "/role"), admin, "{\"role\":\"AGENT\"}")).isEqualTo("agency_required");
        ok(patch("/api/admin/accounts/" + staff.id() + "/role"), admin,
                "{\"role\":\"AGENT\",\"agencyId\":\"" + created.get("id").asText() + "\"}");
        assertThat(ok(get("/api/agency/residences"), staff, null)).isEmpty();

        assertThat(code(delete("/api/admin/agencies/" + agencyId(OUEST)), admin, null)).isEqualTo("in_use");
        assertThat(status(delete("/api/admin/agencies/" + created.get("id").asText()), admin, null)).isIn(200, 204);
        assertThat(status(get("/api/admin/agencies"), staff, null)).isEqualTo(403);
    }

    @Test
    @DisplayName("le compte d’un résident indique l’agence qui gère sa résidence")
    void residentAccountShowsItsAgency() throws Exception {
        Session admin = admin();
        resident("jade@example.com", "JARDIN4C");
        JsonNode accounts = ok(get("/api/admin/accounts"), admin, null);
        JsonNode jade = null;
        for (JsonNode a : accounts) if (a.get("email").asText().equals("jade@example.com")) jade = a;
        assertThat(jade).isNotNull();
        assertThat(jade.get("agencyName").asText()).isEqualTo(OUEST);
    }
}
