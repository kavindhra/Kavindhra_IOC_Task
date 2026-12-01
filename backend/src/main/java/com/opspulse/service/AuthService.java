package com.opspulse.service;
import com.opspulse.dto.AuthDtos.*;
import com.opspulse.enums.Role;
import com.opspulse.model.User;
import com.opspulse.repository.UserRepository;
import com.opspulse.security.JwtUtil;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.authentication.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
@Service
public class AuthService {
    private final UserRepository users; private final PasswordEncoder encoder; private final AuthenticationManager auth; private final JwtUtil jwt;
    public AuthService(UserRepository users,PasswordEncoder encoder,AuthenticationManager auth,JwtUtil jwt){this.users=users;this.encoder=encoder;this.auth=auth;this.jwt=jwt;}
    public AuthResponse register(RegisterRequest r){
        if(users.existsByEmail(r.email().toLowerCase())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Email already registered");
        User u=users.save(new User(r.name().trim(),r.email().toLowerCase(),encoder.encode(r.password()),Role.EMPLOYEE));
        return response(u);
    }
    public AuthResponse login(LoginRequest r){
        try{auth.authenticate(new UsernamePasswordAuthenticationToken(r.email().toLowerCase(),r.password()));}
        catch(AuthenticationException ex){throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid email or password");}
        return response(users.findByEmail(r.email().toLowerCase()).orElseThrow());
    }
    public AuthResponse response(User u){return new AuthResponse(jwt.generateToken(u.getEmail(),u.getRole().name()),"Bearer",new UserResponse(u.getId(),u.getName(),u.getEmail(),u.getRole().name()));}
}
