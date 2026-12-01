
package com.opspulse.security;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {

    private static final String SECRET =
            "opspulse-test-secret-key-12345678901234567890";

    @Test
    void shouldGenerateAndExtractEmailFromToken() {
        JwtUtil jwt = new JwtUtil(SECRET, 60000);

        String token = jwt.generateToken(
                "employee@test.com", "EMPLOYEE"
        );

        assertNotNull(token);
        assertEquals(
                "employee@test.com",
                jwt.extractEmail(token)
        );
    }

    @Test
    void shouldAcceptValidToken() {
        JwtUtil jwt = new JwtUtil(SECRET, 60000);

        String token = jwt.generateToken(
                "employee@test.com", "EMPLOYEE"
        );

        assertTrue(jwt.isValid(token, "employee@test.com"));
    }

    @Test
    void shouldRejectTokenForDifferentEmail() {
        JwtUtil jwt = new JwtUtil(SECRET, 60000);

        String token = jwt.generateToken(
                "employee@test.com", "EMPLOYEE"
        );

        assertFalse(jwt.isValid(token, "admin@test.com"));
    }

    @Test
    void shouldRejectInvalidToken() {
        JwtUtil jwt = new JwtUtil(SECRET, 60000);

        assertFalse(jwt.isValid("invalid-token", "employee@test.com"));
    }

    @Test
    void shouldRejectExpiredToken() {
        JwtUtil jwt = new JwtUtil(SECRET, -1000);

        String token = jwt.generateToken(
                "employee@test.com", "EMPLOYEE"
        );

        assertFalse(jwt.isValid(token, "employee@test.com"));
    }

    @Test
    void shouldRejectSecretShorterThan32Bytes() {
        assertThrows(
                IllegalArgumentException.class,
                () -> new JwtUtil("short-secret", 60000)
        );
    }
}
