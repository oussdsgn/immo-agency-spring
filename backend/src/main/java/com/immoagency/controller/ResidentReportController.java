package com.immoagency.controller;

import com.immoagency.dto.resident.*;
import com.immoagency.service.ResidentReportService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Signalements côté résident. */
@RestController
@RequestMapping("/api/me/reports")
public class ResidentReportController {

    private final ResidentReportService reports;

    public ResidentReportController(ResidentReportService reports) {
        this.reports = reports;
    }

    @GetMapping
    public List<ReportSummaryDto> list(@RequestParam(required = false) UUID unitId) {
        return reports.myReports(unitId);
    }

    @GetMapping("/{id}")
    public ReportDetailDto get(@PathVariable UUID id) {
        return reports.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReportDetailDto create(@Valid @RequestBody CreateReportRequest request) {
        return reports.create(request);
    }

    @PostMapping("/{id}/messages")
    public ReportDetailDto addMessage(@PathVariable UUID id, @Valid @RequestBody MessageRequest request) {
        return reports.addMessage(id, request);
    }

    @PostMapping("/{id}/feedback")
    public ReportDetailDto feedback(@PathVariable UUID id, @Valid @RequestBody FeedbackRequest request) {
        return reports.submitFeedback(id, request);
    }
}
