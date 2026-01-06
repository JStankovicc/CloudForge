package com.raf.nwp.service;

import com.raf.nwp.dto.MachineStatusUpdate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class WebSocketService {

    private final SimpMessagingTemplate messagingTemplate;
    private final Set<Long> subscribedMachines = ConcurrentHashMap.newKeySet();

    public WebSocketService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void subscribeMachines(Set<Long> machineIds) {
        if (machineIds != null) {
            subscribedMachines.addAll(machineIds);
        }
    }

    public void unsubscribeMachines(Set<Long> machineIds) {
        if (machineIds != null) {
            subscribedMachines.removeAll(machineIds);
        }
    }

    public void sendStatusUpdate(MachineStatusUpdate update) {
        if (subscribedMachines.contains(update.getMachineId())) {
            messagingTemplate.convertAndSend("/topic/machine-status", update);
        }
    }

    public Set<Long> getSubscribedMachines() {
        return subscribedMachines;
    }
}

