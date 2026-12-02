package com.immoagency.controller;

import com.immoagency.dto.resident.AnnouncementDto;
import com.immoagency.dto.resident.NotificationDto;
import com.immoagency.service.AnnouncementService;
import com.immoagency.service.NotificationService;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

/** Notifications et annonces du résident connecté. */
@RestController
@RequestMapping("/api/me")
public class ResidentCommunicationController {

    private final NotificationService notifications;
    private final AnnouncementService announcements;

    public ResidentCommunicationController(NotificationService notifications, AnnouncementService announcements) {
        this.notifications = notifications;
        this.announcements = announcements;
    }

    @GetMapping("/notifications")
    public List<NotificationDto> notifications() {
        return notifications.mine();
    }

    @PostMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markRead(@PathVariable UUID id) {
        notifications.markRead(id);
    }

    @PostMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void markAllRead() {
        notifications.markAllRead();
    }

    @GetMapping("/announcements")
    public List<AnnouncementDto> announcements() {
        return announcements.forCurrentResident();
    }
}
