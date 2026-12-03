package com.immoagency;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Base des tests d’intégration : l’application complète (sécurité, contrôleurs, services,
 * Hibernate, Flyway) contre un vrai PostgreSQL lancé dans Docker. Chaque test part d’une base vide.
 */
@SpringBootTest(properties = {"app.test-accounts.enabled=false", "app.demo.showcase=false"})
@AutoConfigureMockMvc
public abstract class IntegrationTest {

    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17-alpine");

    static {
        POSTGRES.start();
    }

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected ObjectMapper json;

    @Autowired
    protected JdbcTemplate jdbc;

    /** Une PNG d’un pixel, valide. */
    protected static final String PNG = "data:image/png;base64," + Base64.getEncoder().encodeToString(hex(
            "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c90000000049454e44ae426082"));

    @BeforeEach
    void cleanDatabase() {
        jdbc.execute("truncate users, residences, technicians, listings, password_reset_tokens, agencies restart identity cascade");
        jdbc.execute("alter sequence report_number_seq restart with 1");
    }

    protected record Session(String token, UUID id) {}

    protected MvcResult call(MockHttpServletRequestBuilder req, Session as, Object body) throws Exception {
        if (as != null) {
            req.header("Authorization", "Bearer " + as.token());
        }
        if (body != null) {
            req.contentType(MediaType.APPLICATION_JSON).content(body instanceof String s ? s : json.writeValueAsString(body));
        }
        return mvc.perform(req).andReturn();
    }

    protected int status(MockHttpServletRequestBuilder req, Session as, Object body) throws Exception {
        return call(req, as, body).getResponse().getStatus();
    }

    protected JsonNode ok(MockHttpServletRequestBuilder req, Session as, Object body) throws Exception {
        MvcResult r = call(req, as, body);
        int s = r.getResponse().getStatus();
        if (s >= 300) {
            throw new AssertionError("HTTP " + s + " : " + r.getResponse().getContentAsString());
        }
        String content = r.getResponse().getContentAsString();
        return content.isEmpty() ? null : json.readTree(content);
    }

    protected String code(MockHttpServletRequestBuilder req, Session as, Object body) throws Exception {
        return json.readTree(call(req, as, body).getResponse().getContentAsString()).path("code").asText();
    }

    protected Session session(JsonNode auth) {
        return new Session(auth.get("token").asText(), UUID.fromString(auth.at("/user/id").asText()));
    }

    /** Premier compte agence → administrateur, puis chargement des données de démonstration. */
    protected Session admin() throws Exception {
        Session s = session(ok(post("/api/auth/register-staff"), null,
                "{\"fullName\":\"Nadia Admin\",\"email\":\"admin@example.com\",\"password\":\"Test-password-123\"}"));
        ok(post("/api/auth/bootstrap-admin"), s, null);
        ok(post("/api/admin/demo-data"), s, null);
        return s;
    }

    /** Agent de l’Agence Horizon (résidence El Bahia de la démo). */
    protected Session agent(Session admin, String email) throws Exception {
        return agent(admin, email, "Agence Horizon");
    }

    protected Session agent(Session admin, String email, String agencyName) throws Exception {
        Session s = session(ok(post("/api/auth/register-staff"), null,
                "{\"fullName\":\"Ali Agent\",\"email\":\"" + email + "\",\"password\":\"Test-password-123\"}"));
        ok(patch("/api/admin/accounts/" + s.id() + "/role"), admin, "{\"role\":\"AGENT\",\"agencyId\":\"" + agencyId(agencyName) + "\"}");
        return s;
    }

    protected UUID agencyId(String name) {
        return jdbc.queryForObject("select id from agencies where name = ?", UUID.class, name);
    }

    protected Session resident(String email, String code) throws Exception {
        String codePart = code == null ? "" : ",\"unitCode\":\"" + code + "\",\"occupancy\":\"OWNER\"";
        return session(ok(post("/api/auth/register"), null,
                "{\"fullName\":\"Résident " + email + "\",\"email\":\"" + email + "\",\"password\":\"Test-password-123\"" + codePart + "}"));
    }

    protected UUID firstUnit(Session resident) throws Exception {
        return UUID.fromString(ok(get("/api/me/properties"), resident, null).get(0).get("id").asText());
    }

    protected JsonNode newReport(Session resident, UUID unitId, UUID clientId, String photo) throws Exception {
        String photos = photo == null ? "[]" : "[{\"name\":\"fuite.png\",\"dataUrl\":\"" + photo + "\"}]";
        return ok(post("/api/me/reports"), resident, """
                {"clientId":%s,"unitId":"%s","category":"WATER_LEAK","title":"Fuite sous l’évier",
                 "description":"De l’eau coule sous l’évier de la cuisine depuis ce matin.","location":"KITCHEN","urgency":"URGENT","photos":%s}
                """.formatted(clientId == null ? "null" : "\"" + clientId + "\"", unitId, photos));
    }

    private static byte[] hex(String s) {
        byte[] b = new byte[s.length() / 2];
        for (int i = 0; i < b.length; i++) {
            b[i] = (byte) Integer.parseInt(s.substring(2 * i, 2 * i + 2), 16);
        }
        return b;
    }
}
