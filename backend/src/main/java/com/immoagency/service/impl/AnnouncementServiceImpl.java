package com.immoagency.service.impl;

import com.immoagency.dto.agency.AnnouncementRequest;
import com.immoagency.dto.resident.AnnouncementDto;
import com.immoagency.entity.Agency;
import com.immoagency.entity.Announcement;
import com.immoagency.entity.Residence;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.CommunicationMapper;
import com.immoagency.repository.AnnouncementRepository;
import com.immoagency.repository.MembershipRepository;
import com.immoagency.repository.ResidenceRepository;
import com.immoagency.security.AgencyScope;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.AnnouncementService;
import com.immoagency.service.NotificationService;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AnnouncementServiceImpl implements AnnouncementService {

    private final AnnouncementRepository announcements;
    private final ResidenceRepository residences;
    private final MembershipRepository memberships;
    private final NotificationService notifications;
    private final CommunicationMapper mapper;
    private final AgencyScope scope;

    public AnnouncementServiceImpl(AnnouncementRepository announcements, ResidenceRepository residences, MembershipRepository memberships,
            NotificationService notifications, CommunicationMapper mapper, AgencyScope scope) {
        this.scope = scope;
        this.announcements = announcements;
        this.residences = residences;
        this.memberships = memberships;
        this.notifications = notifications;
        this.mapper = mapper;
    }

    /** Annonces des résidences où le résident a un logement, et annonces envoyées à toutes les résidences de leurs agences. */
    @Override
    @Transactional(readOnly = true)
    public List<AnnouncementDto> forCurrentResident() {
        List<com.immoagency.entity.Membership> mine = memberships.findForUser(CurrentUser.get().id());
        if (mine.isEmpty()) {
            return List.of();
        }
        List<UUID> residenceIds = mine.stream().map(m -> m.getUnit().getBuilding().getResidence().getId()).distinct().toList();
        List<UUID> agencyIds = mine.stream().map(m -> m.getUnit().getBuilding().getResidence().getAgency().getId()).distinct().toList();
        return announcements.findForResidences(residenceIds, agencyIds).stream().limit(50).map(mapper::toDto).toList();
    }

    /** Annonces de l’agence de l’agent ; toutes pour l’administrateur. */
    @Override
    @Transactional(readOnly = true)
    public List<AnnouncementDto> all() {
        UUID mine = scope.current();
        return announcements.findAllWithResidence().stream()
                .filter(a -> mine == null || (a.getAgency() != null && a.getAgency().getId().equals(mine)))
                .limit(100).map(mapper::toDto).toList();
    }

    @Override
    @Transactional
    public AnnouncementDto publish(AnnouncementRequest r) {
        Residence residence = null;
        Agency agency;
        List<UUID> recipients;
        if (r.residenceId() != null) {
            residence = residences.findById(r.residenceId()).orElseThrow(() -> ApiException.notFound("Résidence"));
            scope.require(residence, "Résidence");
            agency = residence.getAgency();
            recipients = memberships.findUserIdsInResidence(residence.getId());
        } else if (scope.isAdmin() && r.agencyId() == null) {
            agency = null; // annonce de l’administrateur à toutes les agences
            recipients = memberships.findAllUserIds();
        } else {
            agency = scope.target(r.agencyId());
            recipients = memberships.findUserIdsInAgency(agency.getId());
        }
        Announcement a = new Announcement();
        a.setResidence(residence);
        a.setAgency(agency);
        a.setTitleFr(r.titleFr().trim());
        a.setTitleAr(r.titleAr().trim());
        a.setBodyFr(r.bodyFr().trim());
        a.setBodyAr(r.bodyAr().trim());
        a.setImportant(r.important());
        a.setPublishedAt(Instant.now());
        a.setRecipients(recipients.size());
        announcements.save(a);
        notifications.notifyAnnouncement(a, recipients);
        return mapper.toDto(a);
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        Announcement a = announcements.findById(id).orElseThrow(() -> ApiException.notFound("Annonce"));
        if (!scope.isAdmin() && (a.getAgency() == null || !scope.allows(a.getAgency()))) {
            throw ApiException.notFound("Annonce");
        }
        announcements.delete(a);
    }
}
