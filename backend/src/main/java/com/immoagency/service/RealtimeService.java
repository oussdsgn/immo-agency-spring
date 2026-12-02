package com.immoagency.service;

import java.util.UUID;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Mises à jour en direct (Server-Sent Events), envoyées après validation de la transaction. */
public interface RealtimeService {
    SseEmitter subscribe(UUID userId, boolean staff);

    void toAgency(String type, UUID reportId);

    void toUser(UUID userId, String type, UUID reportId);
}
