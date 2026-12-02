package com.immoagency.controller;

import com.immoagency.dto.agency.*;
import com.immoagency.service.ResidenceService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** Résidences, bâtiments, logements, codes d’accès et occupants. */
@RestController
@RequestMapping("/api/agency")
public class AgencyResidenceController {

    private final ResidenceService residences;

    public AgencyResidenceController(ResidenceService residences) {
        this.residences = residences;
    }

    @GetMapping("/residences")
    public List<ResidenceSummaryDto> list() {
        return residences.list();
    }

    @GetMapping("/residences/{id}")
    public ResidenceDetailDto get(@PathVariable UUID id) {
        return residences.get(id);
    }

    @PostMapping("/residences")
    @ResponseStatus(HttpStatus.CREATED)
    public ResidenceDetailDto create(@Valid @RequestBody ResidenceRequest request) {
        return residences.create(request);
    }

    @PutMapping("/residences/{id}")
    public ResidenceDetailDto update(@PathVariable UUID id, @Valid @RequestBody ResidenceRequest request) {
        return residences.update(id, request);
    }

    @DeleteMapping("/residences/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        residences.delete(id);
    }

    @PostMapping("/residences/{id}/buildings")
    public ResidenceDetailDto addBuilding(@PathVariable UUID id, @Valid @RequestBody BuildingRequest request) {
        return residences.addBuilding(id, request);
    }

    @DeleteMapping("/buildings/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBuilding(@PathVariable UUID id) {
        residences.deleteBuilding(id);
    }

    @PostMapping("/buildings/{id}/units")
    @ResponseStatus(HttpStatus.CREATED)
    public UnitDto addUnit(@PathVariable UUID id, @Valid @RequestBody UnitRequest request) {
        return residences.addUnit(id, request);
    }

    @DeleteMapping("/units/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteUnit(@PathVariable UUID id) {
        residences.deleteUnit(id);
    }

    @PostMapping("/units/{id}/regenerate-code")
    public Map<String, String> regenerate(@PathVariable UUID id) {
        return Map.of("accessCode", residences.regenerateCode(id));
    }

    @DeleteMapping("/units/{unitId}/members/{userId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(@PathVariable UUID unitId, @PathVariable UUID userId) {
        residences.removeMember(unitId, userId);
    }
}
