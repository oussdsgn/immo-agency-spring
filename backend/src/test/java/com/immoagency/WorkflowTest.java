package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Circuit complet d’un signalement, de son dépôt à l’avis du résident. */
class WorkflowTest extends IntegrationTest {

    private static List<String> types(JsonNode notifications) {
        List<String> t = new ArrayList<>();
        notifications.forEach(n -> t.add(n.get("type").asText()));
        return t;
    }

    @Test
    @DisplayName("parcours complet : dépôt, prise en charge, question, intervention, résolution, avis")
    void fullWorkflow() throws Exception {
        Session admin = admin();
        Session agent = agent(admin, "agent@example.com");
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session nora = resident("nora@example.com", "BAHIA14A");

        JsonNode created = newReport(amine, firstUnit(amine), null, PNG);
        String id = created.get("id").asText();
        assertThat(created.get("reference").asText()).matches("SR-\\d{4}-0001");
        assertThat(created.get("status").asText()).isEqualTo("SUBMITTED");
        assertThat(created.get("photos")).hasSize(1);

        assertThat(code(post("/api/agency/reports/" + id + "/status"), agent, "{\"status\":\"CLOSED\"}")).isEqualTo("invalid_transition");
        ok(post("/api/agency/reports/" + id + "/status"), agent, "{\"status\":\"UNDER_REVIEW\"}");
        ok(post("/api/agency/reports/" + id + "/info-request"), agent, "{\"body\":\"Pouvez-vous envoyer une photo du compteur ?\"}");
        assertThat(ok(get("/api/me/reports/" + id), amine, null).get("status").asText()).isEqualTo("AWAITING_RESIDENT");

        ok(post("/api/me/reports/" + id + "/messages"), amine, "{\"body\":\"Voici la photo.\",\"photos\":[{\"name\":\"c.png\",\"dataUrl\":\"" + PNG + "\"}]}");
        JsonNode afterReply = ok(get("/api/agency/reports/" + id), agent, null);
        assertThat(afterReply.at("/summary/residentActivity").asText()).isEqualTo("REPLY");

        String tech = jdbc.queryForObject("select id from technicians where name like 'Karim%'", String.class);
        JsonNode dispatched = ok(post("/api/agency/reports/" + id + "/dispatch"), agent,
                "{\"technicianId\":\"" + tech + "\",\"scheduledAt\":\"2026-12-24T09:00:00Z\"}");
        assertThat(dispatched.at("/summary/status").asText()).isEqualTo("IN_PROGRESS");
        JsonNode residentView = ok(get("/api/me/reports/" + id), amine, null);
        assertThat(residentView.get("technicianName").asText()).contains("Karim");
        assertThat(residentView.get("events")).anyMatch(e -> e.get("technicianName").asText().contains("Karim"));

        assertThat(status(post("/api/me/reports/" + id + "/feedback"), amine, "{\"fixed\":true,\"rating\":5}")).isEqualTo(400);
        ok(post("/api/agency/reports/" + id + "/status"), agent, "{\"status\":\"RESOLVED\"}");
        assertThat(status(post("/api/me/reports/" + id + "/feedback"), amine, "{\"fixed\":true,\"rating\":6}")).isEqualTo(400);

        // Le problème persiste : retour « en cours », puis nouvelle résolution et avis.
        JsonNode reopened = ok(post("/api/me/reports/" + id + "/feedback"), amine, "{\"fixed\":false,\"comment\":\"Ça fuit encore un peu.\"}");
        assertThat(reopened.get("status").asText()).isEqualTo("IN_PROGRESS");
        ok(post("/api/agency/reports/" + id + "/status"), agent, "{\"status\":\"RESOLVED\"}");
        JsonNode rated = ok(post("/api/me/reports/" + id + "/feedback"), amine, "{\"fixed\":true,\"rating\":4,\"comment\":\"Merci !\"}");
        assertThat(rated.at("/feedback/rating").asInt()).isEqualTo(4);
        assertThat(status(post("/api/me/reports/" + id + "/feedback"), amine, "{\"fixed\":true,\"rating\":5}")).isEqualTo(400);

        ok(post("/api/agency/reports/" + id + "/status"), agent, "{\"status\":\"CLOSED\"}");
        assertThat(code(post("/api/me/reports/" + id + "/messages"), amine, "{\"body\":\"Encore moi\"}")).isEqualTo("report_closed");

        JsonNode detail = ok(get("/api/agency/reports/" + id), agent, null);
        assertThat(detail.get("events").size()).isEqualTo(8);
        assertThat(detail.at("/summary/resolvedAt").isNull()).isFalse();
        assertThat(types(ok(get("/api/me/notifications"), amine, null)))
                .contains("REPORT_SUBMITTED", "INFO_REQUESTED", "INTERVENTION_SCHEDULED", "REPORT_RESOLVED");
        assertThat(ok(get("/api/me/notifications"), nora, null)).isEmpty();
    }

    @Test
    @DisplayName("renvoyer le même signalement (même clientId) ne crée pas de doublon")
    void resubmissionIsIdempotent() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        UUID clientId = UUID.randomUUID();
        JsonNode first = newReport(amine, firstUnit(amine), clientId, null);
        JsonNode again = newReport(amine, firstUnit(amine), clientId, null);
        assertThat(again.get("reference").asText()).isEqualTo(first.get("reference").asText());
        assertThat(jdbc.queryForObject("select count(*) from reports", Integer.class)).isEqualTo(1);
    }

    @Test
    @DisplayName("une annonce notifie uniquement les résidents de sa résidence")
    void announcementNotifiesItsResidence() throws Exception {
        Session admin = admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session jade = resident("jade@example.com", "JARDIN4C");
        String bahia = jdbc.queryForObject("select id from residences where name like '%Bahia%'", String.class);
        ok(post("/api/agency/announcements"), admin, """
                {"residenceId":"%s","titleFr":"Ascenseur","titleAr":"المصعد","bodyFr":"Maintenance mardi.","bodyAr":"صيانة يوم الثلاثاء.","important":false}
                """.formatted(bahia));
        assertThat(types(ok(get("/api/me/notifications"), amine, null))).contains("ANNOUNCEMENT");
        assertThat(types(ok(get("/api/me/notifications"), jade, null))).doesNotContain("ANNOUNCEMENT");
    }

    @Test
    @DisplayName("une annonce sans résidence atteint toutes les résidences ; le nombre de destinataires est connu")
    void announcementToAllResidences() throws Exception {
        Session admin = admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        Session jade = resident("jade@example.com", "JARDIN4C");
        JsonNode summary = ok(get("/api/agency/residences"), admin, null);
        assertThat(summary).allMatch(r -> r.get("residentCount").asLong() == 1);

        JsonNode sent = ok(post("/api/agency/announcements"), admin, """
                {"titleFr":"Fermeture de l’agence","titleAr":"غلق الوكالة","bodyFr":"Fermée vendredi.","bodyAr":"مغلقة يوم الجمعة.","important":true}
                """);
        assertThat(sent.get("recipients").asInt()).isEqualTo(2);
        assertThat(sent.get("residenceId").isNull()).isTrue();
        for (Session s : new Session[] {amine, jade}) {
            assertThat(types(ok(get("/api/me/notifications"), s, null))).contains("ANNOUNCEMENT");
            assertThat(ok(get("/api/me/announcements"), s, null).findValuesAsText("titleFr")).contains("Fermeture de l’agence");
        }
        String jardins = jdbc.queryForObject("select id from residences where name like '%Oran%'", String.class);
        JsonNode scoped = ok(post("/api/agency/announcements"), admin, """
                {"residenceId":"%s","titleFr":"Jardin","titleAr":"الحديقة","bodyFr":"Taille des haies.","bodyAr":"تقليم.","important":false}
                """.formatted(jardins));
        assertThat(scoped.get("recipients").asInt()).isEqualTo(1);
        assertThat(ok(get("/api/me/announcements"), amine, null).findValuesAsText("titleFr")).doesNotContain("Jardin");
    }

    @Test
    @DisplayName("un logement avec des signalements ne peut pas être supprimé")
    void unitInUseCannotBeDeleted() throws Exception {
        Session admin = admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        UUID unit = firstUnit(amine);
        newReport(amine, unit, null, null);
        assertThat(code(delete("/api/admin/units/" + unit), admin, null)).isEqualTo("in_use");
    }

    @Test
    @DisplayName("une résidence créée se relit avec ses équipements")
    void createdResidenceCanBeReadBack() throws Exception {
        Session admin = admin();
        JsonNode created = ok(post("/api/admin/residences"), admin, """
                {"name":"Les Pins","amenities":["parking","elevator"],"agencyId":"%s"}
                """.formatted(agencyId("Agence Horizon")));
        JsonNode read = ok(get("/api/agency/residences/" + created.get("id").asText()), admin, null);
        assertThat(read.get("name").asText()).isEqualTo("Les Pins");
        assertThat(read.get("amenities")).hasSize(2);
    }

    @Test
    @DisplayName("l’administrateur importe la photo d’une résidence, visible sans jeton, puis revient à une photo proposée")
    void residencePhotoUpload() throws Exception {
        Session admin = admin();
        UUID id = jdbc.queryForObject("select id from residences where name like '%Bahia%'", UUID.class);
        String body = """
                {"name":"Résidence El Bahia","agencyId":"%s","photoData":"%s"}
                """.formatted(agencyId("Agence Horizon"), PNG);
        String photo = ok(put("/api/admin/residences/" + id), admin, body).get("photo").asText();
        assertThat(photo).startsWith("custom-");

        var image = call(get("/api/residence-photos/" + id), null, null).getResponse();
        assertThat(image.getStatus()).isEqualTo(200);
        assertThat(image.getContentType()).isEqualTo("image/png");
        assertThat(image.getContentAsByteArray()).isNotEmpty();

        // Le formulaire renvoie la valeur « custom-… » : la photo importée est conservée.
        ok(put("/api/admin/residences/" + id), admin, """
                {"name":"Résidence El Bahia","photo":"%s"}
                """.formatted(photo));
        assertThat(status(get("/api/residence-photos/" + id), null, null)).isEqualTo(200);

        assertThat(code(put("/api/admin/residences/" + id), admin, """
                {"name":"Résidence El Bahia","photoData":"data:image/png;base64,SGVsbG8="}
                """)).isEqualTo("invalid_photo");

        // Une photo proposée remplace la photo importée.
        assertThat(ok(put("/api/admin/residences/" + id), admin, """
                {"name":"Résidence El Bahia","photo":"block-2"}
                """).get("photo").asText()).isEqualTo("block-2");
        assertThat(status(get("/api/residence-photos/" + id), null, null)).isEqualTo(404);
    }
}
