package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.List;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

/** Import / export Excel de l’administration. */
class SpreadsheetTest extends IntegrationTest {

    private byte[] export(Session admin) throws Exception {
        var res = call(get("/api/admin/export"), admin, null).getResponse();
        assertThat(res.getStatus()).isEqualTo(200);
        assertThat(res.getHeader("Content-Disposition")).contains(".xlsx");
        return res.getContentAsByteArray();
    }

    private JsonNode importFile(Session admin, byte[] xlsx, boolean dryRun) throws Exception {
        return ok(multipart("/api/admin/import").file(new MockMultipartFile("file", "import.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xlsx)).param("dryRun", String.valueOf(dryRun)), admin, null);
    }

    /** Classeur de test : une feuille par entrée, première ligne = en-têtes. */
    private static byte[] workbook(Object[]... sheets) throws Exception {
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (Object[] sheet : sheets) {
                Sheet s = wb.createSheet((String) sheet[0]);
                @SuppressWarnings("unchecked")
                List<List<Object>> rows = (List<List<Object>>) sheet[1];
                for (int r = 0; r < rows.size(); r++) {
                    Row row = s.createRow(r);
                    for (int c = 0; c < rows.get(r).size(); c++) {
                        Object v = rows.get(r).get(c);
                        if (v instanceof Number n) row.createCell(c).setCellValue(n.doubleValue());
                        else row.createCell(c).setCellValue(String.valueOf(v));
                    }
                }
            }
            wb.write(out);
            return out.toByteArray();
        }
    }

    private int count(String table) {
        return jdbc.queryForObject("select count(*) from " + table, Integer.class);
    }

    @Test
    @DisplayName("l’export contient toutes les feuilles ; le réimporter ne crée aucun doublon ; réservé à l’administrateur")
    void exportAndReimport() throws Exception {
        Session admin = admin();
        resident("amine@example.com", "BAHIA12A");
        byte[] xlsx = export(admin);
        try (Workbook wb = WorkbookFactory.create(new ByteArrayInputStream(xlsx))) {
            assertThat(wb.getSheet("Agences").getLastRowNum()).isEqualTo(2);
            assertThat(wb.getSheet("Résidences").getRow(1).getCell(1).getStringCellValue()).isNotBlank();
            assertThat(wb.getSheet("Logements").getLastRowNum()).isEqualTo(count("units"));
            boolean amine = false;
            for (Row r : wb.getSheet("Résidents")) amine |= "amine@example.com".equals(r.getCell(1).getStringCellValue());
            assertThat(amine).isTrue();
        }
        int residences = count("residences"), units = count("units"), users = count("users"), members = count("memberships");
        JsonNode report = importFile(admin, xlsx, false);
        assertThat(report.get("applied").asBoolean()).isTrue();
        assertThat(report.get("errors")).isEmpty();
        assertThat(report.get("sheets")).allMatch(s -> s.get("created").asInt() == 0);
        assertThat(List.of(count("residences"), count("units"), count("users"), count("memberships"))).containsExactly(residences, units, users, members);

        Session agent = agent(admin, "horizon@example.com");
        assertThat(status(get("/api/admin/export"), agent, null)).isEqualTo(403);
    }

    @Test
    @DisplayName("import d’un nouveau programme : aperçu sans effet, puis création ; le résident importé active son compte avec son code")
    void importNewDevelopmentAndResidents() throws Exception {
        Session admin = admin();
        byte[] xlsx = workbook(
                new Object[] {"Résidences", List.of(
                        List.of("Agence", "Nom", "Ville", "Type", "Étages", "Équipements"),
                        List.of("Agence Horizon", "Les Oliviers", "Blida", "Tour", 12, "Ascenseur, Parking"))},
                new Object[] {"Logements", List.of(
                        List.of("Résidence", "Bâtiment", "Logement", "Étage", "Surface (m²)", "Pièces"),
                        List.of("Les Oliviers", "A", "101", 1, "84,5", 4),
                        List.of("Les Oliviers", "A", "102", 1, 90, 4))},
                new Object[] {"Résidents", List.of(
                        List.of("Nom complet", "E-mail", "Téléphone", "Résidence", "Bâtiment", "Logement", "Statut"),
                        List.of("Lina Haddad", "Lina.Haddad@example.com", "0550 12 34 56", "Les Oliviers", "A", "101", "Locataire"))});

        int residences = count("residences");
        JsonNode preview = importFile(admin, xlsx, true);
        assertThat(preview.get("applied").asBoolean()).isFalse();
        assertThat(preview.get("errors")).isEmpty();
        assertThat(preview.at("/sheets/1/created").asInt()).isEqualTo(2);
        assertThat(count("residences")).isEqualTo(residences);

        JsonNode done = importFile(admin, xlsx, false);
        assertThat(done.get("applied").asBoolean()).isTrue();
        assertThat(count("residences")).isEqualTo(residences + 1);
        assertThat(jdbc.queryForObject("select style from residences where name = 'Les Oliviers'", String.class)).isEqualTo("tower");
        assertThat(jdbc.queryForObject("select area_sqm from units where number = '101'", java.math.BigDecimal.class)).isEqualByComparingTo("84.5");

        // Compte importé : pas de mot de passe, la connexion échoue.
        assertThat(jdbc.queryForObject("select password_hash from users where email = 'lina.haddad@example.com'", String.class)).isNull();
        assertThat(code(post("/api/auth/login"), null, "{\"email\":\"lina.haddad@example.com\",\"password\":\"Test-password-123\"}"))
                .isEqualTo("invalid_credentials");
        // Sans le code de son logement, l’adresse est « déjà utilisée ».
        String other = jdbc.queryForObject("select access_code from units where number = '102'", String.class);
        assertThat(code(post("/api/auth/register"), null, """
                {"fullName":"Lina H.","email":"lina.haddad@example.com","password":"Test-password-123","unitCode":"%s"}
                """.formatted(other))).isEqualTo("email_taken");
        // Avec le code de son logement, elle active son compte et retrouve son logement.
        String codeA101 = jdbc.queryForObject("select access_code from units where number = '101'", String.class);
        Session lina = session(ok(post("/api/auth/register"), null, """
                {"fullName":"Lina Haddad","email":"lina.haddad@example.com","password":"Test-password-123","unitCode":"%s"}
                """.formatted(codeA101)));
        JsonNode props = ok(get("/api/me/properties"), lina, null);
        assertThat(props).hasSize(1);
        assertThat(props.get(0).get("occupancy").asText()).isEqualTo("TENANT");
        assertThat(props.get(0).get("agencyName").asText()).isEqualTo("Agence Horizon");
        assertThat(status(post("/api/auth/login"), null, "{\"email\":\"lina.haddad@example.com\",\"password\":\"Test-password-123\"}")).isEqualTo(200);
    }

    @Test
    @DisplayName("un fichier avec des erreurs n’enregistre rien et indique la feuille et la ligne de chaque erreur")
    void errorsRollBackEverything() throws Exception {
        Session admin = admin();
        byte[] xlsx = workbook(
                new Object[] {"Résidences", List.of(
                        List.of("Agence", "Nom"),
                        List.of("Agence Horizon", "Valide"),
                        List.of("Agence Inconnue", "Orpheline"))},
                new Object[] {"Résidents", List.of(
                        List.of("Nom complet", "E-mail"),
                        List.of("Sans Arobase", "pas-un-email"))});
        int residences = count("residences");
        JsonNode report = importFile(admin, xlsx, false);
        assertThat(report.get("applied").asBoolean()).isFalse();
        assertThat(report.get("errors")).hasSize(2);
        assertThat(report.at("/errors/0/sheet").asText()).isEqualTo("Résidences");
        assertThat(report.at("/errors/0/row").asInt()).isEqualTo(3);
        assertThat(report.at("/errors/1/sheet").asText()).isEqualTo("Résidents");
        assertThat(count("residences")).isEqualTo(residences);

        assertThat(code(multipart("/api/admin/import").file(new MockMultipartFile("file", "x.xlsx", "text/plain", "pas un classeur".getBytes())),
                admin, null)).isEqualTo("invalid_file");
    }

    @Test
    @DisplayName("une agence suspendue : ses agents perdent l’accès, elle disparaît de l’inscription ; la réactivation rétablit tout")
    void agencySuspension() throws Exception {
        Session admin = admin();
        Session ouest = agent(admin, "ouest@example.com", "Immobilière de l’Ouest");
        String id = agencyId("Immobilière de l’Ouest").toString();

        assertThat(code(patch("/api/admin/agencies/" + id + "/status"), admin, "{\"active\":false}")).isEqualTo("reason_required");
        JsonNode suspended = ok(patch("/api/admin/agencies/" + id + "/status"), admin, "{\"active\":false,\"reason\":\"Contrat non renouvelé\"}");
        assertThat(suspended.get("active").asBoolean()).isFalse();
        assertThat(suspended.get("suspensionReason").asText()).isEqualTo("Contrat non renouvelé");
        assertThat(suspended.get("suspendedAt").isNull()).isFalse();

        assertThat(code(get("/api/agency/reports"), ouest, null)).isEqualTo("agency_suspended");
        assertThat(ok(get("/api/auth/me"), ouest, null).get("agencyActive").asBoolean()).isFalse();
        assertThat(ok(get("/api/auth/agencies"), null, null)).noneMatch(a -> a.get("id").asText().equals(id));
        // L’administrateur garde la main sur les immeubles de l’agence ; les résidents ne sont pas touchés.
        assertThat(ok(get("/api/agency/residences"), admin, null)).anyMatch(r -> r.get("agencyId").asText().equals(id));
        Session jade = resident("jade@example.com", "JARDIN4C");
        assertThat(ok(get("/api/me/properties"), jade, null)).hasSize(1);

        ok(patch("/api/admin/agencies/" + id + "/status"), admin, "{\"active\":true}");
        assertThat(status(get("/api/agency/reports"), ouest, null)).isEqualTo(200);
        assertThat(ok(get("/api/admin/agencies"), admin, null)).allMatch(a -> a.get("active").asBoolean());
    }
}
