package com.cloudforge.controller;

import com.cloudforge.dto.SubscribeRequest;
import com.cloudforge.service.WebSocketService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Controller;

import java.util.HashSet;

@Controller
@RequiredArgsConstructor
public class WebSocketController {

    private final WebSocketService webSocketService;

    @MessageMapping("/subscribe-machines")
    public void subscribe(@Payload SubscribeRequest request, SimpMessageHeaderAccessor headerAccessor) {
        String sessionId = headerAccessor.getSessionId();
        if (request != null && request.getMachineIds() != null && sessionId != null) {
            webSocketService.subscribeMachines(sessionId, new HashSet<>(request.getMachineIds()));
        }
    }

    @MessageMapping("/unsubscribe-machines")
    public void unsubscribe(@Payload SubscribeRequest request, SimpMessageHeaderAccessor headerAccessor) {
        String sessionId = headerAccessor.getSessionId();
        if (request != null && request.getMachineIds() != null && sessionId != null) {
            webSocketService.unsubscribeMachines(sessionId, new HashSet<>(request.getMachineIds()));
        }
    }
}
