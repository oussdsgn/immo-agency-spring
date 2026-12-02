package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Base64;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** Injection SQL, XSS, champs en trop (DTO), tailles, faux fichiers et transactions. */
class InputSafetyTest extends IntegrationTest {

    @Test
    @DisplayName("injection SQL : les charges sont stockées comme du texte, les tables restent intactes")
    void sqlInjectionIsInert() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        String payload = "x'); DROP TABLE reports; --";
        JsonNode r = ok(post("/api/me/reports"), amine, """
                {"unitId":"%s","category":"OTHER","title":"%s","description":"' OR '1'='1 ; DELETE FROM users; --","location":"OTHER","urgency":"LOW"}
                """.formatted(firstUnit(amine), payload));
        assertThat(r.get("title").asText()).isEqualTo(payload);
        assertThat(jdbc.queryForObject("select count(*) from reports", Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("select count(*) from users", Integer.class)).isEqualTo(2);
        assertThat(code(post("/api/auth/login"), null, "{\"email\":\"' OR 1=1 --\",\"password\":\"x\"}")).isEqualTo("validation");
        assertThat(status(get("/api/listings?kind=APARTMENT' OR '1'='1"), null, null)).isEqualTo(400);
    }

    @Test
    @DisplayName("XSS : le HTML est rendu tel quel en JSON (texte), jamais interprété par l’API")
    void htmlIsReturnedAsText() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        String xss = "<img src=x onerror=alert(1)>";
        JsonNode r = ok(post("/api/me/reports"), amine, """
                {"unitId":"%s","category":"OTHER","title":"%s","description":"<script>alert(document.cookie)</script> assez long","location":"OTHER","urgency":"LOW"}
                """.formatted(firstUnit(amine), xss));
        var res = call(get("/api/me/reports/" + r.get("id").asText()), amine, null).getResponse();
        assertThat(res.getContentType()).startsWith("application/json");
        assertThat(json.readTree(res.getContentAsString()).get("title").asText()).isEqualTo(xss);
    }

    @Test
    @DisplayName("DTO : les champs non prévus (rôle, statut…) sont ignorés")
    void massAssignmentIsIgnored() throws Exception {
        admin();
        JsonNode auth = ok(post("/api/auth/register"), null,
                "{\"fullName\":\"Mallory\",\"email\":\"mallory@example.com\",\"password\":\"Test-password-123\",\"role\":\"ADMIN\",\"id\":\"00000000-0000-0000-0000-000000000000\"}");
        assertThat(auth.at("/user/role").asText()).isEqualTo("RESIDENT");
        Session amine = resident("amine@example.com", "BAHIA12A");
        JsonNode r = ok(post("/api/me/reports"), amine, """
                {"unitId":"%s","category":"OTHER","title":"Titre ok","description":"Description assez longue.","location":"OTHER","urgency":"LOW",
                 "status":"CLOSED","number":999,"feedbackRating":5}
                """.formatted(firstUnit(amine)));
        assertThat(r.get("status").asText()).isEqualTo("SUBMITTED");
        assertThat(r.get("reference").asText()).endsWith("-0001");
    }

    @Test
    @DisplayName("tailles et formats : titre trop long, e-mail invalide, téléphone avec du code refusés")
    void sizesAndFormats() throws Exception {
        assertThat(status(post("/api/auth/register"), null,
                "{\"fullName\":\"X\",\"email\":\"pas-un-email\",\"password\":\"Test-password-123\"}")).isEqualTo(400);
        assertThat(status(post("/api/auth/register"), null,
                "{\"fullName\":\"" + "x".repeat(200) + "\",\"email\":\"x@example.com\",\"password\":\"Test-password-123\"}")).isEqualTo(400);
        assertThat(status(post("/api/auth/register"), null,
                "{\"fullName\":\"X\",\"email\":\"y@example.com\",\"password\":\"Test-password-123\",\"phone\":\"<script>\"}")).isEqualTo(400);
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        assertThat(status(post("/api/me/reports"), amine, """
                {"unitId":"%s","category":"OTHER","title":"%s","description":"Description assez longue.","location":"OTHER","urgency":"LOW"}
                """.formatted(firstUnit(amine), "t".repeat(81)))).isEqualTo(400);
    }

    @Test
    @DisplayName("photos : un faux fichier (HTML déguisé en PNG) ou trop lourd est refusé")
    void fakeOrHugePhotosAreRejected() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        String fake = "data:image/png;base64," + Base64.getEncoder().encodeToString("<html><script>alert(1)</script></html>".getBytes());
        assertThat(code(post("/api/me/reports"), amine, reportWithPhoto(firstUnit(amine).toString(), fake))).isEqualTo("invalid_photo");
        String svg = "data:image/svg+xml;base64," + Base64.getEncoder().encodeToString("<svg onload=alert(1)>".getBytes());
        assertThat(code(post("/api/me/reports"), amine, reportWithPhoto(firstUnit(amine).toString(), svg))).isEqualTo("invalid_photo");
        byte[] big = new byte[2 * 1024 * 1024 + 10];
        big[0] = (byte) 0x89; big[1] = 'P'; big[2] = 'N'; big[3] = 'G';
        String huge = "data:image/png;base64," + Base64.getEncoder().encodeToString(big);
        assertThat(status(post("/api/me/reports"), amine, reportWithPhoto(firstUnit(amine).toString(), huge))).isEqualTo(400);
    }

    @Test
    @DisplayName("transaction : si une photo est invalide, rien n’est enregistré (ni signalement, ni notification)")
    void failedCreateRollsBackEverything() throws Exception {
        admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        String fake = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString("not a jpeg".getBytes());
        assertThat(status(post("/api/me/reports"), amine, reportWithPhoto(firstUnit(amine).toString(), fake))).isEqualTo(400);
        assertThat(jdbc.queryForObject("select count(*) from reports", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from report_events", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from notifications", Integer.class)).isZero();
    }

    @Test
    @DisplayName("transaction : une intervention vers un technicien inactif ne modifie rien")
    void failedDispatchChangesNothing() throws Exception {
        Session admin = admin();
        Session amine = resident("amine@example.com", "BAHIA12A");
        String id = newReport(amine, firstUnit(amine), null, null).get("id").asText();
        String tech = jdbc.queryForObject("select id from technicians where name like 'Karim%'", String.class);
        ok(patch("/api/agency/technicians/" + tech + "/active"), admin, "{\"active\":false}");
        assertThat(status(post("/api/agency/reports/" + id + "/dispatch"), admin,
                "{\"technicianId\":\"" + tech + "\",\"scheduledAt\":\"2026-12-24T09:00:00Z\"}")).isEqualTo(404);
        JsonNode r = ok(get("/api/agency/reports/" + id), admin, null);
        assertThat(r.at("/summary/status").asText()).isEqualTo("SUBMITTED");
        assertThat(r.get("events")).hasSize(1);
    }

    private static String reportWithPhoto(String unit, String dataUrl) {
        return """
                {"unitId":"%s","category":"OTHER","title":"Titre ok","description":"Description assez longue.","location":"OTHER","urgency":"LOW",
                 "photos":[{"name":"p.png","dataUrl":"%s"}]}
                """.formatted(unit, dataUrl);
    }
}
