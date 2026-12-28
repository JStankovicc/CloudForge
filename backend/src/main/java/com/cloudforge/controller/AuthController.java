package com.cloudforge.controller;

import com.cloudforge.annotation.RequiresPermission;
import com.cloudforge.dto.AuthResponse;
import com.cloudforge.dto.LoginRequest;
import com.cloudforge.dto.RegisterRequest;
import com.cloudforge.model.Permission;
import com.cloudforge.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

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
