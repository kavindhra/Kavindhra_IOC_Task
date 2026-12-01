
package com.opspulse.security;

import jakarta.servlet.FilterChain;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.User;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class JwtFilterTest {

    @Mock
    private JwtUtil jwt;

    @Mock
    private CustomUserDetailsService users;

    @Mock
    private FilterChain chain;

    private JwtFilter filter;

    @BeforeEach
    void setUp() {
        filter = new JwtFilter(jwt, users);
    }

    @Test
    void invalidTokenShouldReturn401() throws Exception {
        MockHttpServletRequest request =
                new MockHttpServletRequest();

        request.addHeader("Authorization", "Bearer invalid-token");

        MockHttpServletResponse response =
                new MockHttpServletResponse();

        when(jwt.extractEmail("invalid-token"))
                .thenThrow(new IllegalArgumentException("Invalid token"));

        filter.doFilter(request, response, chain);

        assertEquals(401, response.getStatus());
        assertTrue(response.getContentAsString()
                .contains("Invalid or expired token"));

        verify(chain, never()).doFilter(request, response);
    }

    @Test
    void validTokenShouldAuthenticateUser() throws Exception {
        MockHttpServletRequest request =
                new MockHttpServletRequest();

        request.addHeader("Authorization", "Bearer valid-token");

        MockHttpServletResponse response =
                new MockHttpServletResponse();

        UserDetails details = User.withUsername("employee@test.com")
                .password("password")
                .roles("EMPLOYEE")
                .build();

        when(jwt.extractEmail("valid-token"))
                .thenReturn("employee@test.com");

        when(jwt.isValid("valid-token", "employee@test.com"))
                .thenReturn(true);

        when(users.loadUserByUsername("employee@test.com"))
                .thenReturn(details);

        filter.doFilter(request, response, chain);

        assertEquals(200, response.getStatus());

        verify(chain).doFilter(request, response);
    }
}
