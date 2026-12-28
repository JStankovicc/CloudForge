package com.cloudforge.service;

import com.cloudforge.dto.AuthResponse;
import com.cloudforge.dto.LoginRequest;
import com.cloudforge.dto.RegisterRequest;
import com.cloudforge.model.Permission;
import com.cloudforge.model.User;
import com.cloudforge.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@Transactional
class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        userRepository.deleteAll();
    }

    @Test
    void registerHashesPasswordAndIssuesValidJwt() {
        RegisterRequest request = new RegisterRequest(
                "Jane",
                "Doe",
                "securePass123",
                "jane.doe@cloudforge.dev",
                List.of(Permission.SEARCH_MACHINES, Permission.START_MACHINE)
        );

        AuthResponse response = authService.register(request);
        assertNotNull(response.getToken());
        assertTrue(jwtService.validateToken(response.getToken()));
        assertEquals("jane.doe@cloudforge.dev", jwtService.extractEmail(response.getToken()));

        User saved = userRepository.findByEmail("jane.doe@cloudforge.dev").orElseThrow();
        assertNotEquals("securePass123", saved.getPassword());
        assertTrue(passwordEncoder.matches("securePass123", saved.getPassword()));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        RegisterRequest request = new RegisterRequest(
                "Jane",
                "Doe",
                "securePass123",
                "duplicate@cloudforge.dev",
                List.of(Permission.SEARCH_MACHINES)
        );
        authService.register(request);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> authService.register(request));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void loginSucceedsWithValidCredentialsAndFailsWithWrongPassword() {
        RegisterRequest register = new RegisterRequest(
                "John",
                "Smith",
                "mySecret!",
                "john@cloudforge.dev",
                List.of(Permission.READ_USERS)
        );
        authService.register(register);

        AuthResponse response = authService.login(new LoginRequest("john@cloudforge.dev", "mySecret!"));
        assertNotNull(response.getToken());
        assertTrue(jwtService.validateToken(response.getToken()));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> authService.login(new LoginRequest("john@cloudforge.dev", "wrongPassword"))
        );
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
    }
}
