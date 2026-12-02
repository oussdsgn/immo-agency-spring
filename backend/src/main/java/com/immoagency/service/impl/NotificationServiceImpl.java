package com.immoagency.service.impl;

import com.immoagency.dto.resident.NotificationDto;
import com.immoagency.entity.Announcement;
import com.immoagency.entity.Membership;
import com.immoagency.entity.Notification;
import com.immoagency.entity.Report;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.NotificationType;
import com.immoagency.exception.ApiException;
import com.immoagency.mapper.CommunicationMapper;
import com.immoagency.repository.MembershipRepository;
import com.immoagency.repository.NotificationRepository;
import com.immoagency.repository.UserRepository;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.NotificationService;
import com.immoagency.service.RealtimeService;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notifications;
    private final MembershipRepository memberships;
    private final UserRepository users;
    private final RealtimeService realtime;
    private final CommunicationMapper mapper;

    public NotificationServiceImpl(NotificationRepository notifications, MembershipRepository memberships, UserRepository users,
            RealtimeService realtime, CommunicationMapper mapper) {
        this.notifications = notifications;
        this.memberships = memberships;
        this.users = users;
        this.realtime = realtime;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationDto> mine() {
        return notifications.findForUser(CurrentUser.get().id(), PageRequest.of(0, 100)).stream().map(mapper::toDto).toList();
    }

    @Override
    @Transactional
    public void markRead(UUID id) {
        Notification n = notifications.findById(id)
                .filter(x -> x.getUser().getId().equals(CurrentUser.get().id()))
                .orElseThrow(() -> ApiException.notFound("Notification"));
        n.setRead(true);
    }

    @Override
    @Transactional
    public void markAllRead() {
        notifications.markAllRead(CurrentUser.get().id());
    }

    @Override
    public void notifyReporter(User resident, Report report) {
        save(resident, NotificationType.REPORT_SUBMITTED, report, null);
    }

    @Override
    public void notifyUnit(Report report, NotificationType type) {
        for (Membership m : memberships.findByUnit(report.getUnit().getId())) {
            if (wants(m.getUser(), type)) {
                save(m.getUser(), type, report, null);
            }
        }
    }

    @Override
    public void notifyAnnouncement(Announcement a) {
        for (UUID userId : memberships.findUserIdsInResidence(a.getResidence().getId())) {
            User u = users.getReferenceById(userId);
            if (u.isPrefAnnouncements()) {
                save(u, NotificationType.ANNOUNCEMENT, null, a);
            }
        }
    }

    /** Préférences du résident : il choisit les catégories de notifications qu’il reçoit. */
    private static boolean wants(User u, NotificationType type) {
        return switch (type) {
            case INFO_REQUESTED -> u.isPrefInfoRequests();
            case ANNOUNCEMENT -> u.isPrefAnnouncements();
            default -> u.isPrefReportUpdates();
        };
    }

    private void save(User user, NotificationType type, Report report, Announcement announcement) {
        Notification n = new Notification();
        n.setUser(user);
        n.setType(type);
        n.setReport(report);
        n.setUnit(report == null ? null : report.getUnit());
        n.setStatus(report == null ? null : report.getStatus());
        n.setAnnouncement(announcement);
        n.setRead(false);
        n.setAt(Instant.now());
        notifications.save(n);
        realtime.toUser(user.getId(), "notification", report == null ? null : report.getId());
    }
}
