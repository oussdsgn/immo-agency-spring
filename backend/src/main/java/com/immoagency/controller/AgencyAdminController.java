package com.immoagency.controller;

import com.immoagency.dto.agency.*;
import com.immoagency.dto.resident.AnnouncementDto;
import com.immoagency.service.*;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Techniciens, annonces et demandes d’acquisition (agence). */
@RestController
@RequestMapping("/api/agency")
public class AgencyAdminController {

    private final TechnicianService technicians;
    private final AnnouncementService announcements;
    private final ListingService listings;

    public AgencyAdminController(TechnicianService technicians, AnnouncementService announcements, ListingService listings) {
        this.technicians = technicians;
        this.announcements = announcements;
        this.listings = listings;
    }

    @GetMapping("/technicians")
    public List<TechnicianDto> technicians(@RequestParam(defaultValue = "false") boolean all) {
        return technicians.list(all);
    }

    @PostMapping("/technicians")
    @ResponseStatus(HttpStatus.CREATED)
    public TechnicianDto addTechnician(@Valid @RequestBody TechnicianRequest request) {
        return technicians.create(request);
    }

    @PatchMapping("/technicians/{id}/active")
    public TechnicianDto setActive(@PathVariable UUID id, @RequestBody ActiveRequest request) {
        return technicians.setActive(id, request.active());
    }

    @GetMapping("/announcements")
    public List<AnnouncementDto> announcements() {
        return announcements.all();
    }

    @PostMapping("/announcements")
    @ResponseStatus(HttpStatus.CREATED)
    public AnnouncementDto publish(@Valid @RequestBody AnnouncementRequest request) {
        return announcements.publish(request);
    }

    @DeleteMapping("/announcements/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAnnouncement(@PathVariable UUID id) {
        announcements.delete(id);
    }

    @GetMapping("/leads")
    public List<LeadDto> leads() {
        return listings.leads();
    }

    @PatchMapping("/leads/{id}/handled")
    public LeadDto handled(@PathVariable UUID id, @RequestBody HandledRequest request) {
        return listings.setHandled(id, request.handled());
    }
}
