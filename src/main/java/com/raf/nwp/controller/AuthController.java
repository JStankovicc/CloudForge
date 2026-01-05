package com.raf.nwp.controller;

import com.raf.nwp.annotation.RequiresPermission;
import com.raf.nwp.dto.AuthResponse;
import com.raf.nwp.dto.LoginRequest;
import com.raf.nwp.dto.RegisterRequest;
import com.raf.nwp.model.Permission;
import com.raf.nwp.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthService authService;

    @PostMapping("/register")
    @RequiresPermission(Permission.CREATE_USERS)
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(response);
    }
}
