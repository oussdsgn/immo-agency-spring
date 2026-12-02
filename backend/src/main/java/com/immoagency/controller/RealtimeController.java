package com.immoagency.controller;

import com.immoagency.security.AuthenticatedUser;
import com.immoagency.security.CurrentUser;
import com.immoagency.service.RealtimeService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/** Flux temps réel : alertes agence pour l’équipe, notifications pour les résidents. */
@RestController
public class RealtimeController {

    private final RealtimeService realtime;

    public RealtimeController(RealtimeService realtime) {
        this.realtime = realtime;
    }

    @GetMapping(path = "/api/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        AuthenticatedUser me = CurrentUser.get();
        return realtime.subscribe(me.id(), me.isStaff());
    }
}
