package com.immoagency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

/** Fiche client des agences : identité légale, contrat, logo / couverture et documents. */
class AgencyProfileTest extends IntegrationTest {

    private static final String FULL = """
            {"name":"Atlas Immobilier","city":"Blida","phone":"+213 25 00 00 00","email":"Contact@Atlas.example.com",
             "address":"3 rue des Roses, Blida","website":"www.atlas.example","legalName":"SARL Atlas Immobilier","legalForm":"SARL",
             "rcNumber":"09/00-0123456B21","nif":"000909012345678","nis":"000909010203040","taxArticle":"09012345678",
             "legalRepName":"Amel Saidi","legalRepTitle":"Gérante","contactName":"Riad Amrani","contactPhone":"0550 11 22 33",
             "contactEmail":"riad@atlas.example.com","contractNumber":"IMMO-2026-020","contractPlan":"Premium",
             "contractStart":"2026-01-01","contractEnd":"2027-12-31","contractAutoRenew":true,"monthlyFee":45000.50,
             "billingEmail":"compta@atlas.example.com","notes":"Paiement trimestriel","logoData":"%s","coverData":"%s"}
            """.formatted(PNG, PNG);

    @Test
    @DisplayName("fiche complète avec logo et couverture ; dates incohérentes refusées ; images publiques puis retirées")
    void fullProfileAndImages() throws Exception {
        Session admin = admin();
        JsonNode a = ok(post("/api/admin/agencies"), admin, FULL);
        String id = a.get("id").asText();
        assertThat(a.get("legalName").asText()).isEqualTo("SARL Atlas Immobilier");
        assertThat(a.get("email").asText()).isEqualTo("contact@atlas.example.com");
        assertThat(a.get("contractEnd").asText()).isEqualTo("2027-12-31");
        assertThat(a.get("contractAutoRenew").asBoolean()).isTrue();
        assertThat(a.get("monthlyFee").decimalValue()).isEqualByComparingTo("45000.50");
        assertThat(a.get("logoVersion").isNull()).isFalse();
        assertThat(a.get("coverVersion").isNull()).isFalse();

        var img = call(get("/api/agency-images/" + id + "/logo"), null, null).getResponse();
        assertThat(img.getStatus()).isEqualTo(200);
        assertThat(img.getContentType()).isEqualTo("image/png");
        assertThat(status(get("/api/agency-images/" + id + "/other"), null, null)).isEqualTo(404);
        assertThat(ok(get("/api/admin/agencies/" + id), admin, null).get("contactName").asText()).isEqualTo("Riad Amrani");

        assertThat(code(put("/api/admin/agencies/" + id), admin, FULL.replace("\"2027-12-31\"", "\"2025-12-31\"")))
                .isEqualTo("invalid_contract_dates");
        assertThat(status(put("/api/admin/agencies/" + id), admin, FULL.replace("000909012345678", "<script>"))).isEqualTo(400);

        JsonNode updated = ok(put("/api/admin/agencies/" + id), admin, """
                {"name":"Atlas Immobilier","city":"Blida","legalName":"SARL Atlas Immobilier","removeLogo":true}
                """);
        assertThat(updated.get("logoVersion").isNull()).isTrue();
        assertThat(updated.get("coverVersion").isNull()).isFalse();
        assertThat(status(get("/api/agency-images/" + id + "/logo"), null, null)).isEqualTo(404);
    }

    @Test
    @DisplayName("documents du dossier : PDF accepté, type vérifié, téléchargement réservé à l’administrateur")
    void documents() throws Exception {
        Session admin = admin();
        String id = agencyId("Agence Horizon").toString();
        byte[] pdf = "%PDF-1.4\n% contrat signé\n".getBytes();
        JsonNode doc = ok(multipart("/api/admin/agencies/" + id + "/documents")
                .file(new MockMultipartFile("file", "../../Contrat Horizon 2025.pdf", "application/pdf", pdf)).param("category", "contract"), admin, null);
        assertThat(doc.get("name").asText()).isEqualTo("Contrat Horizon 2025.pdf");
        assertThat(doc.get("category").asText()).isEqualTo("CONTRACT");
        assertThat(doc.get("contentType").asText()).isEqualTo("application/pdf");

        assertThat(code(multipart("/api/admin/agencies/" + id + "/documents")
                .file(new MockMultipartFile("file", "virus.pdf", "application/pdf", "MZ pas un pdf".getBytes())), admin, null)).isEqualTo("invalid_document");
        assertThat(code(multipart("/api/admin/agencies/" + id + "/documents")
                .file(new MockMultipartFile("file", "a.pdf", "application/pdf", pdf)).param("category", "SECRET"), admin, null)).isEqualTo("invalid_category");

        assertThat(ok(get("/api/admin/agencies/" + id + "/documents"), admin, null)).hasSize(1);
        assertThat(ok(get("/api/admin/agencies"), admin, null)).anyMatch(a -> a.get("id").asText().equals(id) && a.get("documents").asInt() == 1);
        String url = "/api/admin/agencies/" + id + "/documents/" + doc.get("id").asText();
        var res = call(get(url), admin, null).getResponse();
        assertThat(res.getStatus()).isEqualTo(200);
        assertThat(res.getContentAsByteArray()).isEqualTo(pdf);
        assertThat(res.getHeader("Content-Disposition")).startsWith("attachment");
        assertThat(status(get(url), null, null)).isEqualTo(401);
        assertThat(status(get(url), agent(admin, "horizon@example.com"), null)).isEqualTo(403);
        // Un document n’est accessible que via son agence.
        assertThat(status(get("/api/admin/agencies/" + agencyId("Immobilière de l’Ouest") + "/documents/" + doc.get("id").asText()), admin, null)).isEqualTo(404);

        assertThat(status(delete(url), admin, null)).isEqualTo(204);
        assertThat(ok(get("/api/admin/agencies/" + id + "/documents"), admin, null)).isEmpty();
    }

    @Test
    @DisplayName("démo : fiches clients renseignées ; l’export contient la fiche et l’import la met à jour")
    void demoProfilesAndSpreadsheet() throws Exception {
        Session admin = admin();
        JsonNode horizon = ok(get("/api/admin/agencies/" + agencyId("Agence Horizon")), admin, null);
        assertThat(horizon.get("legalName").asText()).isEqualTo("SARL Horizon Immobilier");
        assertThat(horizon.get("contractEnd").isNull()).isFalse();

        byte[] xlsx = call(get("/api/admin/export"), admin, null).getResponse().getContentAsByteArray();
        byte[] edited;
        try (Workbook wb = WorkbookFactory.create(new ByteArrayInputStream(xlsx)); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet s = wb.getSheet("Agences");
            Row h = s.getRow(0);
            int plan = -1, end = -1;
            for (int c = 0; c < h.getLastCellNum(); c++) {
                if (h.getCell(c).getStringCellValue().equals("Formule")) plan = c;
                if (h.getCell(c).getStringCellValue().equals("Fin du contrat")) end = c;
            }
            for (Row r : s) {
                if (r.getCell(0).getStringCellValue().equals("Agence Horizon")) {
                    assertThat(r.getCell(8).getStringCellValue()).isEqualTo("16/00-0987654B19");
                    r.getCell(plan).setCellValue("Entreprise");
                    r.getCell(end).setCellValue("31/12/2030");
                }
            }
            wb.write(out);
            edited = out.toByteArray();
        }
        JsonNode report = ok(multipart("/api/admin/import").file(new MockMultipartFile("file", "a.xlsx", "application/octet-stream", edited)), admin, null);
        assertThat(report.get("errors")).isEmpty();
        horizon = ok(get("/api/admin/agencies/" + agencyId("Agence Horizon")), admin, null);
        assertThat(horizon.get("contractPlan").asText()).isEqualTo("Entreprise");
        assertThat(horizon.get("contractEnd").asText()).isEqualTo("2030-12-31");
        assertThat(horizon.get("nif").asText()).isEqualTo("001916098765432");
    }
}
