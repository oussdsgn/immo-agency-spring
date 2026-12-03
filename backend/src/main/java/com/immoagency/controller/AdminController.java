package com.immoagency.controller;

import com.immoagency.dto.admin.AgencyAssignRequest;
import com.immoagency.dto.admin.AgencyDto;
import com.immoagency.dto.admin.AgencyRequest;
import com.immoagency.service.AgencyService;
import com.immoagency.dto.admin.AccountDto;
import com.immoagency.dto.admin.AdminStatsDto;
import com.immoagency.dto.agency.RoleChangeRequest;
import com.immoagency.service.AdminService;
import com.immoagency.service.DemoDataService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Tableau de bord administrateur : chiffres clés, comptes, rôles et données de démonstration (ADMIN). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService admin;
    private final DemoDataService demo;
    private final AgencyService agencies;

    public AdminController(AdminService admin, DemoDataService demo, AgencyService agencies) {
        this.agencies = agencies;
        this.admin = admin;
        this.demo = demo;
    }

    @GetMapping("/stats")
    public AdminStatsDto stats() {
        return admin.stats();
    }

    @GetMapping("/accounts")
    public List<AccountDto> accounts() {
        return admin.accounts();
    }

    @PatchMapping("/accounts/{id}/role")
    public AccountDto role(@PathVariable UUID id, @Valid @RequestBody RoleChangeRequest request) {
        return admin.changeRole(id, request.role(), request.agencyId());
    }

    @PatchMapping("/accounts/{id}/agency")
    public AccountDto agency(@PathVariable UUID id, @RequestBody AgencyAssignRequest request) {
        return admin.assignAgency(id, request.agencyId());
    }

    @GetMapping("/agencies")
    public List<AgencyDto> agencies() {
        return agencies.list();
    }

    @GetMapping("/agencies/{id}")
    public AgencyDto agency(@PathVariable UUID id) {
        return agencies.get(id);
    }

    @GetMapping("/agencies/{id}/documents")
    public List<com.immoagency.dto.admin.AgencyDocumentDto> documents(@PathVariable UUID id) {
        return agencies.documents(id);
    }

    @PostMapping(path = "/agencies/{id}/documents", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public com.immoagency.dto.admin.AgencyDocumentDto addDocument(@PathVariable UUID id, @RequestParam("file") org.springframework.web.multipart.MultipartFile file,
            @RequestParam(defaultValue = "OTHER") String category) throws java.io.IOException {
        return agencies.addDocument(id, file.getOriginalFilename(), category, file.getBytes());
    }

    /** Téléchargement réservé à l’administrateur (jeton requis) : jamais affiché en ligne. */
    @GetMapping("/agencies/{id}/documents/{documentId}")
    public org.springframework.http.ResponseEntity<byte[]> document(@PathVariable UUID id, @PathVariable UUID documentId) {
        com.immoagency.entity.AgencyDocument d = agencies.document(id, documentId);
        return org.springframework.http.ResponseEntity.ok()
                .contentType(org.springframework.http.MediaType.parseMediaType(d.getContentType()))
                .header("Content-Disposition", org.springframework.http.ContentDisposition.attachment()
                        .filename(d.getName(), java.nio.charset.StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .header("Cache-Control", "no-store")
                .body(d.getData());
    }

    @DeleteMapping("/agencies/{id}/documents/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteDocument(@PathVariable UUID id, @PathVariable UUID documentId) {
        agencies.deleteDocument(id, documentId);
    }

    @PostMapping("/agencies")
    @ResponseStatus(HttpStatus.CREATED)
    public AgencyDto createAgency(@Valid @RequestBody AgencyRequest request) {
        return agencies.create(request);
    }

    @PutMapping("/agencies/{id}")
    public AgencyDto updateAgency(@PathVariable UUID id, @Valid @RequestBody AgencyRequest request) {
        return agencies.update(id, request);
    }

    @PatchMapping("/agencies/{id}/status")
    public AgencyDto setAgencyStatus(@PathVariable UUID id, @Valid @RequestBody com.immoagency.dto.admin.AgencyStatusRequest request) {
        return agencies.setStatus(id, request);
    }

    @DeleteMapping("/agencies/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAgency(@PathVariable UUID id) {
        agencies.delete(id);
    }

    @DeleteMapping("/accounts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        admin.deleteAccount(id);
    }

    @PostMapping("/demo-data")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void loadDemo() {
        demo.load();
    }
}
