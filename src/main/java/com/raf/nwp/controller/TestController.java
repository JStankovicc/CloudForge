package com.raf.nwp.controller;

import com.raf.nwp.annotation.RequiresPermission;
import com.raf.nwp.model.Permission;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/test")
public class TestController {

    @GetMapping("/public")
    public ResponseEntity<Map<String, String>> publicEndpoint() {
        Map<String, String> response = new HashMap<>();
        response.put("message", "Ovo je javni endpoint, ne zahteva autentifikaciju");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/protected")
    @RequiresPermission(Permission.READ_USERS)
    public ResponseEntity<Map<String, Object>> protectedEndpoint(HttpServletRequest request) {
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Ovo je zaštićeni endpoint - zahteva READ_USERS permisiju");
        response.put("firstName", request.getAttribute("firstName"));
        response.put("lastName", request.getAttribute("lastName"));
        response.put("fullName", request.getAttribute("fullName"));
        response.put("userId", request.getAttribute("userId"));
        response.put("permissions", request.getAttribute("permissions"));
        return ResponseEntity.ok(response);
    }

    @GetMapping("/machines")
    @RequiresPermission({Permission.SEARCH_MACHINES, Permission.START_MACHINE})
    public ResponseEntity<Map<String, Object>> machinesEndpoint(HttpServletRequest request) {
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Ovo je endpoint za mašine - zahteva SEARCH_MACHINES ili START_MACHINE");
        response.put("firstName", request.getAttribute("firstName"));
        response.put("lastName", request.getAttribute("lastName"));
        response.put("fullName", request.getAttribute("fullName"));
        response.put("userId", request.getAttribute("userId"));
        return ResponseEntity.ok(response);
    }

    @GetMapping("/admin-machines")
    @RequiresPermission(Permission.ADMIN_ALL_MACHINES)
    public ResponseEntity<Map<String, Object>> adminMachinesEndpoint(HttpServletRequest request) {
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Ovo je admin endpoint za mašine - zahteva ADMIN_ALL_MACHINES");
        response.put("firstName", request.getAttribute("firstName"));
        response.put("lastName", request.getAttribute("lastName"));
        response.put("fullName", request.getAttribute("fullName"));
        response.put("userId", request.getAttribute("userId"));
        return ResponseEntity.ok(response);
    }

    @GetMapping("/strict")
    @RequiresPermission(value = {Permission.CREATE_USERS, Permission.UPDATE_USERS}, requireAll = true)
    public ResponseEntity<Map<String, Object>> strictEndpoint(HttpServletRequest request) {
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Ovo zahteva i CREATE_USERS i UPDATE_USERS permisije");
        response.put("firstName", request.getAttribute("firstName"));
        response.put("lastName", request.getAttribute("lastName"));
        response.put("fullName", request.getAttribute("fullName"));
        return ResponseEntity.ok(response);
    }
}
