package com.raf.nwp.controller;

import com.raf.nwp.dto.SubscribeRequest;
import com.raf.nwp.service.WebSocketService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import java.util.HashSet;

@Controller
public class WebSocketController {

    @Autowired
    private WebSocketService webSocketService;

    @MessageMapping("/subscribe-machines")
    public void subscribe(@Payload SubscribeRequest request) {
        if (request.getMachineIds() != null) {
            webSocketService.subscribeMachines(new HashSet<>(request.getMachineIds()));
        }
    }

    @MessageMapping("/unsubscribe-machines")
    public void unsubscribe(@Payload SubscribeRequest request) {
        if (request.getMachineIds() != null) {
            webSocketService.unsubscribeMachines(new HashSet<>(request.getMachineIds()));
        }
    }
}

