package com.immoagency.service;

import java.util.UUID;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Mises à jour en direct (Server-Sent Events), envoyées après validation de la transaction. */
public interface RealtimeService {
    /** Abonnement : un résident reçoit ses événements, un agent ceux de son agence, l’administrateur ceux de toutes. */
    SseEmitter subscribe(com.immoagency.security.AuthenticatedUser user);

    /** Événement pour l’équipe de l’agence concernée et pour l’administrateur. */
    void toAgency(UUID agencyId, String type, UUID reportId);

    void toUser(UUID userId, String type, UUID reportId);
}
