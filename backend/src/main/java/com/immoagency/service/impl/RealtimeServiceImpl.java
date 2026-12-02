package com.immoagency.service.impl;

import com.immoagency.service.RealtimeService;
import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Canal temps réel par Server-Sent Events. Les événements ne portent que le type et
 * l’identifiant du signalement : le client recharge ensuite ce qu’il a le droit de voir.
 * Ils partent après le COMMIT, pour que le client lise des données déjà enregistrées.
 */
@Service
public class RealtimeServiceImpl implements RealtimeService {

    private final Set<SseEmitter> agency = new CopyOnWriteArraySet<>();
    private final Map<UUID, Set<SseEmitter>> users = new ConcurrentHashMap<>();

    @Override
    public SseEmitter subscribe(UUID userId, boolean staff) {
        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L);
        Set<SseEmitter> target = staff ? agency : users.computeIfAbsent(userId, k -> new CopyOnWriteArraySet<>());
        target.add(emitter);
        Runnable remove = () -> target.remove(emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(remove);
        emitter.onError(e -> remove.run());
        send(emitter, "ready", Map.of("type", "ready"), target);
        return emitter;
    }

    @Override
    public void toAgency(String type, UUID reportId) {
        afterCommit(() -> agency.forEach(e -> send(e, "message", payload(type, reportId), agency)));
    }

    @Override
    public void toUser(UUID userId, String type, UUID reportId) {
        afterCommit(() -> {
            Set<SseEmitter> set = users.get(userId);
            if (set != null) {
                set.forEach(e -> send(e, "message", payload(type, reportId), set));
            }
        });
    }

    /** Commentaire périodique pour garder les connexions ouvertes à travers les proxys. */
    @Scheduled(fixedRate = 25_000)
    public void heartbeat() {
        agency.forEach(e -> ping(e, agency));
        users.values().forEach(set -> set.forEach(e -> ping(e, set)));
    }

    private static Map<String, Object> payload(String type, UUID reportId) {
        return reportId == null ? Map.of("type", type) : Map.of("type", type, "reportId", reportId.toString());
    }

    private static void afterCommit(Runnable r) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    r.run();
                }
            });
        } else {
            r.run();
        }
    }

    private static void send(SseEmitter e, String name, Object data, Set<SseEmitter> owner) {
        try {
            e.send(SseEmitter.event().name(name).data(data));
        } catch (IOException | IllegalStateException ex) {
            owner.remove(e);
        }
    }

    private static void ping(SseEmitter e, Set<SseEmitter> owner) {
        try {
            e.send(SseEmitter.event().comment("ping"));
        } catch (IOException | IllegalStateException ex) {
            owner.remove(e);
        }
    }
}
