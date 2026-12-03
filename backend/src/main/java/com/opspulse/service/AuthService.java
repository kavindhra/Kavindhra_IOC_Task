
package com.opspulse.service;

import com.opspulse.dto.AuthDtos.*;
import com.opspulse.enums.Role;
import com.opspulse.model.User;
import com.opspulse.repository.UserRepository;
import com.opspulse.security.JwtUtil;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthenticationManager auth;
    private final JwtUtil jwt;

    public AuthService(
            UserRepository users,
            PasswordEncoder encoder,
            AuthenticationManager auth,
            JwtUtil jwt) {

        this.users = users;
        this.encoder = encoder;
        this.auth = auth;
        this.jwt = jwt;
    }

    public AuthResponse register(RegisterRequest r) {

        String email = r.email().trim().toLowerCase();

        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Email already registered"
            );
        }

        User u = new User(
            r.name().trim(),
            email,
            encoder.encode(r.password()),
            Role.EMPLOYEE
        );

        User savedUser = users.save(u);

        return response(savedUser);
    }

    public AuthResponse login(LoginRequest r) {

        String email = r.email().trim().toLowerCase();

        try {
            auth.authenticate(
                new UsernamePasswordAuthenticationToken(
                    email,
                    r.password()
                )
            );
        } catch (AuthenticationException ex) {
            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Invalid email or password"
            );
        }

        User user = users.findByEmail(email)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "User not found"
            ));

        return response(user);
    }

    public AuthResponse response(User u) {

        String role = u.getRole().name();

        String token = jwt.generateToken(
            u.getEmail(),
            role
        );

        UserResponse userResponse = new UserResponse(
            u.getId(),
            u.getName(),
            u.getEmail(),
            role
        );

        return new AuthResponse(
            token,
            "Bearer",
            userResponse
        );
    }
}
