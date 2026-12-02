package com.immoagency.controller;

import com.immoagency.dto.agency.*;
import com.immoagency.dto.resident.MessageRequest;
import com.immoagency.service.AgencyReportService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

/** Traitement des signalements par l’agence (rôles AGENT et ADMIN). */
@RestController
@RequestMapping("/api/agency/reports")
public class AgencyReportController {

    private final AgencyReportService reports;

    public AgencyReportController(AgencyReportService reports) {
        this.reports = reports;
    }

    @GetMapping
    public List<AgencyReportSummaryDto> list() {
        return reports.list();
    }

    @GetMapping("/{id}")
    public AgencyReportDetailDto get(@PathVariable UUID id) {
        return reports.get(id);
    }

    @PostMapping("/{id}/status")
    public AgencyReportDetailDto status(@PathVariable UUID id, @Valid @RequestBody StatusChangeRequest request) {
        return reports.changeStatus(id, request);
    }

    @PostMapping("/{id}/info-request")
    public AgencyReportDetailDto infoRequest(@PathVariable UUID id, @Valid @RequestBody InfoRequestRequest request) {
        return reports.requestInfo(id, request);
    }

    @PostMapping("/{id}/dispatch")
    public AgencyReportDetailDto dispatch(@PathVariable UUID id, @Valid @RequestBody DispatchRequest request) {
        return reports.dispatch(id, request);
    }

    @PostMapping("/{id}/messages")
    public AgencyReportDetailDto message(@PathVariable UUID id, @Valid @RequestBody MessageRequest request) {
        return reports.sendMessage(id, request);
    }
}
