package com.immoagency.service.impl;

import com.immoagency.dto.resident.*;
import com.immoagency.entity.*;
import com.immoagency.entity.enums.*;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.ReportMapper;
import com.immoagency.repository.MembershipRepository;
import com.immoagency.repository.ReportRepository;
import com.immoagency.repository.UnitRepository;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.AccessGuard;
import com.immoagency.security.AuthenticatedUser;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.NotificationService;
import com.immoagency.service.PhotoService;
import com.immoagency.service.RealtimeService;
import com.immoagency.service.ResidentReportService;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ResidentReportServiceImpl implements ResidentReportService {

    private final ReportRepository reports;
    private final UnitRepository units;
    private final UserRepository users;
    private final MembershipRepository memberships;
    private final AccessGuard guard;
    private final PhotoService photos;
    private final NotificationService notifications;
    private final RealtimeService realtime;
    private final ReportMapper mapper;
    private final EntityManager em;

    public ResidentReportServiceImpl(ReportRepository reports, UnitRepository units, UserRepository users, MembershipRepository memberships,
            AccessGuard guard, PhotoService photos, NotificationService notifications, RealtimeService realtime, ReportMapper mapper,
            EntityManager em) {
        this.reports = reports;
        this.units = units;
        this.users = users;
        this.memberships = memberships;
        this.guard = guard;
        this.photos = photos;
        this.notifications = notifications;
        this.realtime = realtime;
        this.mapper = mapper;
        this.em = em;
    }

    private Report load(UUID id) {
        Report r = reports.findById(id).orElseThrow(() -> ApiException.notFound("Signalement"));
        guard.requireResidentOf(CurrentUser.get(), r);
        return r;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReportSummaryDto> myReports(UUID unitId) {
        AuthenticatedUser me = CurrentUser.get();
        List<UUID> unitIds = memberships.findForUser(me.id()).stream().map(m -> m.getUnit().getId())
                .filter(id -> unitId == null || id.equals(unitId)).toList();
        return unitIds.isEmpty() ? List.of() : reports.findForUnits(unitIds).stream().map(mapper::toSummary).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ReportDetailDto get(UUID reportId) {
        return mapper.toDetail(load(reportId));
    }

    @Override
    @Transactional
    public ReportDetailDto create(CreateReportRequest r) {
        AuthenticatedUser me = CurrentUser.get();
        Unit unit = units.findById(r.unitId()).orElseThrow(() -> ApiException.notFound("Logement"));
        guard.requireMember(me, unit.getId());

        UUID id = r.clientId() == null ? UUID.randomUUID() : r.clientId();
        Report existing = reports.findById(id).orElse(null);
        if (existing != null) {
            // Renvoi après une coupure réseau : on rend le signalement déjà enregistré.
            if (!existing.getResident().getId().equals(me.id())) {
                throw ApiException.conflict("conflict", "Identifiant déjà utilisé");
            }
            return mapper.toDetail(existing);
        }

        User resident = users.getReferenceById(me.id());
        Instant now = Instant.now();
        Report report = new Report();
        report.setId(id);
        report.setNumber(reports.nextNumber());
        report.setUnit(unit);
        report.setResident(resident);
        report.setCategory(r.category());
        report.setTitle(r.title().trim());
        report.setDescription(r.description().trim());
        report.setLocation(r.location());
        report.setUrgency(r.urgency());
        report.setStatus(ReportStatus.SUBMITTED);
        report.setCreatedAt(now);
        report.setUpdatedAt(now);
        report.getEvents().add(event(report, ReportStatus.SUBMITTED, null, resident, now));
        photos.attach(report, null, r.photos(), resident, AuthorKind.RESIDENT);
        em.persist(report);

        notifications.notifyReporter(resident, report);
        realtime.toAgency(report.getUnit().getBuilding().getResidence().getAgency().getId(), "report_created", report.getId());
        return mapper.toDetail(report);
    }

    @Override
    @Transactional
    public ReportDetailDto addMessage(UUID reportId, MessageRequest r) {
        Report report = load(reportId);
        if (!report.getStatus().isOpen()) {
            throw ApiException.badRequest("report_closed", "Ce dossier est terminé");
        }
        boolean noText = r.body() == null || r.body().isBlank();
        if (noText && (r.photos() == null || r.photos().isEmpty())) {
            throw ApiException.badRequest("validation", "Message vide");
        }
        User author = users.getReferenceById(CurrentUser.get().id());
        Instant now = Instant.now();
        ReportMessage m = message(report, author, CurrentUser.get().fullName(), noText ? "" : r.body().trim(), now);
        report.getMessages().add(m);
        em.persist(m);
        photos.attach(report, m, r.photos(), author, AuthorKind.RESIDENT);
        report.setResidentActivityKind(ResidentActivity.REPLY);
        report.setResidentActivityAt(now);
        report.setUpdatedAt(now);
        realtime.toAgency(report.getUnit().getBuilding().getResidence().getAgency().getId(), "resident_activity", report.getId());
        return mapper.toDetail(report);
    }

    @Override
    @Transactional
    public ReportDetailDto submitFeedback(UUID reportId, FeedbackRequest r) {
        Report report = load(reportId);
        if (report.getStatus() != ReportStatus.RESOLVED || report.getFeedbackAt() != null) {
            throw ApiException.badRequest("not_allowed", "Avis possible uniquement sur un dossier résolu, une seule fois");
        }
        User resident = users.getReferenceById(CurrentUser.get().id());
        Instant now = Instant.now();
        if (r.fixed()) {
            if (r.rating() == null) {
                throw ApiException.badRequest("validation", "Note de 1 à 5 requise");
            }
            report.setFeedbackRating(r.rating());
            report.setFeedbackComment(r.comment() == null || r.comment().isBlank() ? null : r.comment().trim());
            report.setFeedbackAt(now);
            report.setResidentActivityKind(ResidentActivity.FEEDBACK);
        } else {
            // Le problème persiste : le dossier repart « en cours de traitement ».
            report.setStatus(ReportStatus.IN_PROGRESS);
            ReportEvent e = event(report, ReportStatus.IN_PROGRESS, "timeline.notes.reopenedByResident", resident, now);
            report.getEvents().add(e);
            if (r.comment() != null && !r.comment().isBlank()) {
                ReportMessage m = message(report, resident, CurrentUser.get().fullName(), r.comment().trim(), now);
                report.getMessages().add(m);
            }
            report.setResidentActivityKind(ResidentActivity.REOPEN);
        }
        report.setResidentActivityAt(now);
        report.setUpdatedAt(now);
        realtime.toAgency(report.getUnit().getBuilding().getResidence().getAgency().getId(), "resident_activity", report.getId());
        return mapper.toDetail(report);
    }

    private static ReportEvent event(Report report, ReportStatus status, String note, User actor, Instant at) {
        ReportEvent e = new ReportEvent();
        e.setReport(report);
        e.setStatus(status);
        e.setNote(note);
        e.setSource(EventSource.RESIDENT);
        e.setActor(actor);
        e.setAt(at);
        return e;
    }

    private static ReportMessage message(Report report, User author, String name, String body, Instant at) {
        ReportMessage m = new ReportMessage();
        m.setReport(report);
        m.setAuthorKind(AuthorKind.RESIDENT);
        m.setAuthor(author);
        m.setAuthorName(name.length() > 120 ? name.substring(0, 120) : name);
        m.setBody(body);
        m.setInfoRequest(false);
        m.setAt(at);
        return m;
    }
}
