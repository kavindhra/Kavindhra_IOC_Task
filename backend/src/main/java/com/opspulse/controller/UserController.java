package com.opspulse.controller;
import com.opspulse.dto.AuthDtos.UserResponse;
import com.opspulse.service.UserService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/users")
public class UserController {
    private final UserService service;
    public UserController(UserService service){this.service=service;}
    @GetMapping("/engineers") @PreAuthorize("hasAnyRole('ADMIN','ENGINEER')") public List<UserResponse> engineers(){return service.engineers();}
}
