package com.immoagency.service;

import com.immoagency.dto.resident.NotificationDto;
import com.immoagency.entity.Announcement;
import com.immoagency.entity.Report;
import com.immoagency.entity.User;
import com.immoagency.entity.enums.NotificationType;
import java.util.List;
import java.util.UUID;

public interface NotificationService {
    List<NotificationDto> mine();

    void markRead(UUID notificationId);

    void markAllRead();

    /** Accusé de réception au résident qui vient de déposer un signalement. */
    void notifyReporter(User resident, Report report);

    /** Notifie les occupants du logement du signalement, selon leurs préférences. */
    void notifyUnit(Report report, NotificationType type);

    /** Notifie les résidents concernés (une résidence ou toutes) d’une nouvelle annonce. */
    void notifyAnnouncement(Announcement announcement, java.util.List<java.util.UUID> recipients);
}
