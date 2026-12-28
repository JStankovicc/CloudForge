package com.cloudforge.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "secret", "cloudforge-unit-test-secret-key-at-least-256-bits-long");
        ReflectionTestUtils.setField(jwtService, "expiration", 3600000L);
    }

    @Test
    void generateAndExtractClaims() {
        String token = jwtService.generateToken(
                "Alex",
                "Mercer",
                "admin@cloudforge.dev",
                42L,
                List.of("SEARCH_MACHINES", "START_MACHINE")
        );

        assertTrue(jwtService.validateToken(token));
        assertEquals("Alex", jwtService.extractFirstName(token));
        assertEquals("Mercer", jwtService.extractLastName(token));
        assertEquals("Alex Mercer", jwtService.extractFullName(token));
        assertEquals("admin@cloudforge.dev", jwtService.extractEmail(token));
        assertEquals(42L, jwtService.extractUserId(token));
        assertEquals(List.of("SEARCH_MACHINES", "START_MACHINE"), jwtService.extractPermissions(token));
        assertFalse(jwtService.isTokenExpired(token));
    }

    @Test
    void tamperedTokenIsInvalid() {
        String token = jwtService.generateToken(
                "Alex",
                "Mercer",
                "admin@cloudforge.dev",
                1L,
                List.of("READ_USERS")
        );

        String tampered = token.substring(0, token.length() - 2) + "xx";
        assertFalse(jwtService.validateToken(tampered));
    }

    @Test
    void expiredTokenIsInvalid() {
        ReflectionTestUtils.setField(jwtService, "expiration", -1000L);
        String token = jwtService.generateToken(
                "Alex",
                "Mercer",
                "admin@cloudforge.dev",
                1L,
                List.of()
        );

        assertFalse(jwtService.validateToken(token));
    }
}
