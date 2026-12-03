package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;

@TestPropertySource(properties = "app.demo.showcase=true")
class ShowcaseDemoTest extends IntegrationTest {

    @Test
    @DisplayName("jeu de démonstration vitrine : résidences avec photos, résidents, signalements à toutes les étapes, une seule fois")
    void showcaseIsRichAndIdempotent() throws Exception {
        Session admin = admin();
        ok(post("/api/admin/demo-data"), admin, null); // second chargement : rien n’est dupliqué

        JsonNode stats = ok(get("/api/admin/stats"), admin, null);
        assertThat(stats.get("residences").asLong()).isEqualTo(7);
        assertThat(stats.at("/accounts/RESIDENT").asLong()).isEqualTo(20);
        for (String status : new String[] {"SUBMITTED", "UNDER_REVIEW", "IN_PROGRESS", "AWAITING_RESIDENT", "RESOLVED", "CLOSED", "REJECTED"}) {
            assertThat(stats.at("/reports/" + status).asLong()).as(status).isPositive();
        }
        assertThat(stats.get("openLeads").asLong()).isEqualTo(3);
        assertThat(stats.get("agencies").asLong()).isEqualTo(3);
        JsonNode agencies = ok(get("/api/admin/agencies"), admin, null);
        assertThat(agencies).allMatch(a -> a.get("residences").asLong() > 0 && a.get("residents").asLong() > 0);

        JsonNode residences = ok(get("/api/agency/residences"), admin, null);
        assertThat(residences).allMatch(r -> r.get("photo").asText().matches("(block|tower|villa|terrace)-[1-5]"));
        assertThat(residences).allMatch(r -> r.get("residentCount").asLong() > 0);

        // Un résident fictif se connecte et voit les annonces de sa résidence et celles envoyées à toutes.
        Session samir = session(ok(post("/api/auth/login"), null,
                "{\"email\":\"samir.hamdi@demo.immo-agency.test\",\"password\":\"Demo-Resident-2026\"}"));
        JsonNode news = ok(get("/api/me/announcements"), samir, null);
        assertThat(StreamSupport.stream(news.spliterator(), false).map(a -> a.get("residenceName").asText(null)))
                .contains("Tours Sidi Yahia", (String) null)
                .doesNotContain("Résidence El Bahia");
        assertThat(ok(get("/api/me/reports"), samir, null)).isNotEmpty();
    }
}
