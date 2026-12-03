package com.immoagency.service.impl;

import com.immoagency.dto.agency.*;
import com.immoagency.dto.resident.MessageRequest;
import com.immoagency.entity.*;
import com.immoagency.entity.enums.*;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.ReportMapper;
import com.immoagency.repository.ReportRepository;
import com.immoagency.repository.TechnicianRepository;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.AgencyScope;
import com.immoagency.security.AuthenticatedUser;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.AgencyReportService;
import com.immoagency.service.NotificationService;
import com.immoagency.service.PhotoService;
import com.immoagency.service.RealtimeService;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Chaque action de l’agence s’exécute dans une seule transaction : le statut, l’entrée
 * d’historique et les notifications des résidents sont enregistrés ensemble ou pas du tout.
 */
@Service
@Transactional
public class AgencyReportServiceImpl implements AgencyReportService {

    private final ReportRepository reports;
    private final TechnicianRepository technicians;
    private final UserRepository users;
    private final NotificationService notifications;
    private final PhotoService photos;
    private final RealtimeService realtime;
    private final ReportMapper mapper;
    private final EntityManager em;
    private final AgencyScope scope;

    public AgencyReportServiceImpl(ReportRepository reports, TechnicianRepository technicians, UserRepository users,
            NotificationService notifications, PhotoService photos, RealtimeService realtime, ReportMapper mapper, EntityManager em,
            AgencyScope scope) {
        this.scope = scope;
        this.reports = reports;
        this.technicians = technicians;
        this.users = users;
        this.notifications = notifications;
        this.photos = photos;
        this.realtime = realtime;
        this.mapper = mapper;
        this.em = em;
    }

    /** Signalement d’une résidence de l’agence de l’agent (ou de n’importe quelle agence pour l’administrateur). */
    private Report load(UUID id) {
        Report r = reports.findById(id).orElseThrow(() -> ApiException.notFound("Signalement"));
        scope.require(r.getUnit().getBuilding().getResidence(), "Signalement");
        return r;
    }

    private static UUID agencyOf(Report r) {
        return r.getUnit().getBuilding().getResidence().getAgency().getId();
    }

    private User actor() {
        return users.getReferenceById(CurrentUser.get().id());
    }

    @Override
    @Transactional(readOnly = true)
    public List<AgencyReportSummaryDto> list() {
        return reports.findAllForAgency().stream().filter(r -> scope.allows(agencyOf(r))).map(mapper::toAgencySummary).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public AgencyReportDetailDto get(UUID id) {
        return mapper.toAgencyDetail(load(id));
    }

    @Override
    public AgencyReportDetailDto changeStatus(UUID id, StatusChangeRequest r) {
        Report report = load(id);
        if (!report.getStatus().agencyCanMoveTo(r.status())) {
            throw ApiException.conflict("invalid_transition", "Ce changement de statut n’est pas autorisé à cette étape");
        }
        Instant now = Instant.now();
        moveTo(report, r.status(), blankToNull(r.note()), null, null, now);
        if (r.status() == ReportStatus.RESOLVED) {
            // Une nouvelle résolution attend une nouvelle confirmation du résident.
            report.setFeedbackRating(null);
            report.setFeedbackComment(null);
            report.setFeedbackAt(null);
            if (report.getResolvedAt() == null) {
                report.setResolvedAt(now);
            }
        }
        boolean done = r.status() == ReportStatus.RESOLVED || r.status() == ReportStatus.CLOSED;
        notifications.notifyUnit(report, done ? NotificationType.REPORT_RESOLVED : NotificationType.REPORT_STATUS_CHANGED);
        realtime.toAgency(agencyOf(report), "report_updated", report.getId());
        return mapper.toAgencyDetail(report);
    }

    @Override
    public AgencyReportDetailDto requestInfo(UUID id, InfoRequestRequest r) {
        Report report = load(id);
        boolean already = report.getStatus() == ReportStatus.AWAITING_RESIDENT;
        if (!already && !report.getStatus().agencyCanMoveTo(ReportStatus.AWAITING_RESIDENT)) {
            throw ApiException.conflict("invalid_transition", "Impossible de demander des informations à cette étape");
        }
        Instant now = Instant.now();
        report.getMessages().add(message(report, r.body().trim(), true, now));
        if (!already) {
            moveTo(report, ReportStatus.AWAITING_RESIDENT, null, null, null, now);
        }
        report.setUpdatedAt(now);
        notifications.notifyUnit(report, NotificationType.INFO_REQUESTED);
        realtime.toAgency(agencyOf(report), "report_updated", report.getId());
        return mapper.toAgencyDetail(report);
    }

    @Override
    public AgencyReportDetailDto dispatch(UUID id, DispatchRequest r) {
        Report report = load(id);
        if (!report.getStatus().isOpen()) {
            throw ApiException.conflict("invalid_transition", "Le dossier est terminé");
        }
        // Le technicien doit travailler pour l’agence qui gère la résidence.
        Technician tech = technicians.findById(r.technicianId()).filter(Technician::isActive)
                .filter(t -> t.getAgency().getId().equals(agencyOf(report)))
                .orElseThrow(() -> ApiException.notFound("Technicien"));
        ReportStatus to = report.getStatus() == ReportStatus.IN_PROGRESS || report.getStatus().agencyCanMoveTo(ReportStatus.IN_PROGRESS)
                ? ReportStatus.IN_PROGRESS : report.getStatus();
        report.setAssignee(tech);
        report.setScheduledAt(r.scheduledAt());
        String note = blankToNull(r.note());
        moveTo(report, to, note == null ? "timeline.notes.technicianScheduled" : note, mapper.technicianLabel(tech), r.scheduledAt(), Instant.now());
        notifications.notifyUnit(report, NotificationType.INTERVENTION_SCHEDULED);
        realtime.toAgency(agencyOf(report), "report_updated", report.getId());
        return mapper.toAgencyDetail(report);
    }

    @Override
    public AgencyReportDetailDto sendMessage(UUID id, MessageRequest r) {
        Report report = load(id);
        boolean noText = r.body() == null || r.body().isBlank();
        if (noText && (r.photos() == null || r.photos().isEmpty())) {
            throw ApiException.badRequest("validation", "Message vide");
        }
        Instant now = Instant.now();
        ReportMessage m = message(report, noText ? "" : r.body().trim(), false, now);
        report.getMessages().add(m);
        em.persist(m);
        photos.attach(report, m, r.photos(), actor(), AuthorKind.AGENCY);
        report.setUpdatedAt(now);
        notifications.notifyUnit(report, NotificationType.AGENCY_MESSAGE);
        return mapper.toAgencyDetail(report);
    }

    /** Change le statut ET écrit l’entrée d’historique correspondante (jamais l’un sans l’autre). */
    private void moveTo(Report report, ReportStatus status, String note, String technicianName, Instant scheduledAt, Instant now) {
        report.setStatus(status);
        report.setUpdatedAt(now);
        ReportEvent e = new ReportEvent();
        e.setReport(report);
        e.setStatus(status);
        e.setNote(note);
        e.setSource(EventSource.AGENCY);
        e.setActor(actor());
        e.setTechnicianName(technicianName);
        e.setScheduledAt(scheduledAt);
        e.setAt(now);
        report.getEvents().add(e);
    }

    private ReportMessage message(Report report, String body, boolean infoRequest, Instant now) {
        AuthenticatedUser me = CurrentUser.get();
        ReportMessage m = new ReportMessage();
        m.setReport(report);
        m.setAuthorKind(AuthorKind.AGENCY);
        m.setAuthor(actor());
        m.setAuthorName(me.fullName().length() > 120 ? me.fullName().substring(0, 120) : me.fullName());
        m.setBody(body);
        m.setInfoRequest(infoRequest);
        m.setAt(now);
        return m;
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
