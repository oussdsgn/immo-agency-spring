package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Cloisonnement : un résident ne voit et ne modifie que ce qui concerne ses logements. */
class IsolationTest extends IntegrationTest {

    @Test
    @DisplayName("un voisin ne peut ni lire, ni répondre, ni noter le signalement d’un autre logement")
    void neighbourCannotTouchAReport() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session nora = resident("nora@example.com", "BAHIA14A");
        JsonNode report = newReport(amine, firstUnit(amine), null, null);
        String id = report.get("id").asText();
        assertThat(status(get("/api/me/reports/" + id), nora, null)).isEqualTo(404);
        assertThat(status(post("/api/me/reports/" + id + "/messages"), nora, "{\"body\":\"Je regarde\"}")).isEqualTo(404);
        assertThat(status(post("/api/me/reports/" + id + "/feedback"), nora, "{\"fixed\":true,\"rating\":1}")).isEqualTo(404);
        assertThat(ok(get("/api/me/reports"), nora, null)).isEmpty();
    }

    @Test
    @DisplayName("on ne peut pas signaler sur le logement d’un autre")
    void cannotReportOnSomeoneElsesUnit() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session nora = resident("nora@example.com", "BAHIA14A");
        UUID amineUnit = firstUnit(amine);
        assertThat(status(post("/api/me/reports"), nora, """
                {"unitId":"%s","category":"OTHER","title":"Titre ok","description":"Description assez longue.","location":"OTHER","urgency":"LOW"}
                """.formatted(amineUnit))).isEqualTo(404);
    }

    @Test
    @DisplayName("un code logement invalide est refusé ; un code régénéré remplace l’ancien")
    void accessCodes() throws Exception {
        Session admin = admin();
        assertThat(code(post("/api/auth/register"), null,
                "{\"fullName\":\"X\",\"email\":\"x@example.com\",\"password\":\"Test-password-123\",\"unitCode\":\"ZZZZZZZZ\"}")).isEqualTo("invalid_code");
        assertThat(jdbc.queryForObject("select count(*) from users where email = 'x@example.com'", Integer.class)).isZero();
        UUID unit = jdbc.queryForObject("select id from units where access_code = 'BAHIA21B'", UUID.class);
        String code = ok(post("/api/agency/units/" + unit + "/regenerate-code"), admin, null).get("accessCode").asText();
        Session jade = resident("jade@example.com", null);
        assertThat(code(post("/api/me/properties/claim"), jade, "{\"code\":\"BAHIA21B\",\"occupancy\":\"TENANT\"}")).isEqualTo("invalid_code");
        assertThat(status(post("/api/me/properties/claim"), jade, "{\"code\":\"" + code + "\",\"occupancy\":\"TENANT\"}")).isEqualTo(200);
    }

    @Test
    @DisplayName("les annonces ne sont visibles que des résidents de la résidence concernée")
    void announcementsStayInTheirResidence() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session jade = resident("jade@example.com", "JARDIN4C");
        assertThat(ok(get("/api/me/announcements"), amine, null)).allMatch(a -> a.get("residenceName").asText().contains("Bahia"));
        assertThat(ok(get("/api/me/announcements"), jade, null)).allMatch(a -> a.get("residenceName").asText().contains("Oran"));
    }

    @Test
    @DisplayName("un résident ne lit ni ne marque les notifications d’un autre")
    void notificationsArePrivate() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session nora = resident("nora@example.com", "BAHIA14A");
        newReport(amine, firstUnit(amine), null, null);
        String notif = ok(get("/api/me/notifications"), amine, null).get(0).get("id").asText();
        assertThat(ok(get("/api/me/notifications"), nora, null)).isEmpty();
        assertThat(status(post("/api/me/notifications/" + notif + "/read"), nora, null)).isEqualTo(404);
    }
}
