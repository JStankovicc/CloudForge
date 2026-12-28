package com.cloudforge.service;

import com.cloudforge.dto.MachineStatusUpdate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class WebSocketService {

    private final SimpMessagingTemplate messagingTemplate;
    private final Map<String, Set<Long>> sessionSubscriptions = new ConcurrentHashMap<>();

    public WebSocketService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void subscribeMachines(String sessionId, Set<Long> machineIds) {
        if (sessionId == null || machineIds == null || machineIds.isEmpty()) {
            return;
        }
        sessionSubscriptions
                .computeIfAbsent(sessionId, key -> ConcurrentHashMap.newKeySet())
                .addAll(machineIds);
    }

    public void unsubscribeMachines(String sessionId, Set<Long> machineIds) {
        if (sessionId == null || machineIds == null || machineIds.isEmpty()) {
            return;
        }
        Set<Long> subscribed = sessionSubscriptions.get(sessionId);
        if (subscribed != null) {
            subscribed.removeAll(machineIds);
            if (subscribed.isEmpty()) {
                sessionSubscriptions.remove(sessionId);
            }
        }
    }

    public void removeSession(String sessionId) {
        if (sessionId != null) {
            sessionSubscriptions.remove(sessionId);
        }
    }

    public void sendStatusUpdate(MachineStatusUpdate update) {
        if (update == null || update.getMachineId() == null) {
            return;
        }
        boolean anySubscribed = sessionSubscriptions.values().stream()
                .anyMatch(ids -> ids.contains(update.getMachineId()));
        if (anySubscribed) {
            messagingTemplate.convertAndSend("/topic/machine-status", update);
        }
    }

    public Set<Long> getSubscribedMachines() {
        if (sessionSubscriptions.isEmpty()) {
            return Collections.emptySet();
        }
        return sessionSubscriptions.values().stream()
                .flatMap(Set::stream)
                .collect(Collectors.toUnmodifiableSet());
    }
}
