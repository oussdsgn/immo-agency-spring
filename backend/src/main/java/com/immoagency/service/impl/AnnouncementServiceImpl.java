package com.immoagency.service.impl;

import com.immoagency.dto.agency.AnnouncementRequest;
import com.immoagency.dto.resident.AnnouncementDto;
import com.immoagency.entity.Announcement;
import com.immoagency.entity.Residence;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.CommunicationMapper;
import com.immoagency.repository.AnnouncementRepository;
import com.immoagency.repository.MembershipRepository;
import com.immoagency.repository.ResidenceRepository;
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

    public AnnouncementServiceImpl(AnnouncementRepository announcements, ResidenceRepository residences, MembershipRepository memberships,
            NotificationService notifications, CommunicationMapper mapper) {
        this.announcements = announcements;
        this.residences = residences;
        this.memberships = memberships;
        this.notifications = notifications;
        this.mapper = mapper;
    }

    /** Annonces des résidences où le résident a un logement, et annonces envoyées à toutes les résidences. */
    @Override
    @Transactional(readOnly = true)
    public List<AnnouncementDto> forCurrentResident() {
        List<UUID> residenceIds = memberships.findForUser(CurrentUser.get().id()).stream()
                .map(m -> m.getUnit().getBuilding().getResidence().getId()).distinct().toList();
        return residenceIds.isEmpty() ? List.of() : announcements.findForResidences(residenceIds).stream().limit(50).map(mapper::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<AnnouncementDto> all() {
        return announcements.findAllWithResidence().stream().limit(100).map(mapper::toDto).toList();
    }

    @Override
    @Transactional
    public AnnouncementDto publish(AnnouncementRequest r) {
        Residence residence = r.residenceId() == null ? null
                : residences.findById(r.residenceId()).orElseThrow(() -> ApiException.notFound("Résidence"));
        Announcement a = new Announcement();
        a.setResidence(residence);
        a.setTitleFr(r.titleFr().trim());
        a.setTitleAr(r.titleAr().trim());
        a.setBodyFr(r.bodyFr().trim());
        a.setBodyAr(r.bodyAr().trim());
        a.setImportant(r.important());
        a.setPublishedAt(Instant.now());
        List<UUID> recipients = residence == null ? memberships.findAllUserIds() : memberships.findUserIdsInResidence(residence.getId());
        a.setRecipients(recipients.size());
        announcements.save(a);
        notifications.notifyAnnouncement(a, recipients);
        return mapper.toDto(a);
    }

    @Override
    @Transactional
    public void delete(UUID id) {
        announcements.delete(announcements.findById(id).orElseThrow(() -> ApiException.notFound("Annonce")));
    }
}
