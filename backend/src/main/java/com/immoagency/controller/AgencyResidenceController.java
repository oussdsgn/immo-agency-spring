package com.immoagency.controller;

import com.immoagency.dto.agency.*;
import com.immoagency.service.ResidenceService;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

/** Consultation des résidences, bâtiments, logements et codes d’accès (agence). La structure se gère dans /api/admin. */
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
}
