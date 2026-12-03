package com.immoagency.controller;

import com.immoagency.dto.admin.ImportReportDto;
import com.immoagency.exception.ApiException;
import com.immoagency.service.SpreadsheetService;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** Import / export Excel des agences, résidences, logements et résidents (ADMIN). */
@RestController
@RequestMapping("/api/admin")
public class SpreadsheetController {

    private static final MediaType XLSX = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final SpreadsheetService spreadsheets;

    public SpreadsheetController(SpreadsheetService spreadsheets) {
        this.spreadsheets = spreadsheets;
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export() {
        String name = "immo-agency-" + LocalDate.now() + ".xlsx";
        return ResponseEntity.ok()
                .contentType(XLSX)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .body(spreadsheets.export());
    }

    /** dryRun=true : aperçu sans rien enregistrer ; sinon import (tout ou rien). */
    @PostMapping(path = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ImportReportDto importFile(@RequestParam("file") MultipartFile file, @RequestParam(defaultValue = "false") boolean dryRun) {
        if (file.isEmpty()) {
            throw ApiException.badRequest("invalid_file", "Fichier vide");
        }
        try (InputStream in = file.getInputStream()) {
            return spreadsheets.importWorkbook(in, dryRun);
        } catch (IOException e) {
            throw ApiException.badRequest("invalid_file", "Fichier illisible");
        }
    }
}
