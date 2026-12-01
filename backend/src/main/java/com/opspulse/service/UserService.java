package com.opspulse.service;
import com.opspulse.dto.AuthDtos.UserResponse;
import com.opspulse.enums.Role;
import com.opspulse.repository.UserRepository;
import org.springframework.stereotype.Service;
import java.util.List;
@Service
public class UserService {
    private final UserRepository users;
    public UserService(UserRepository users){this.users=users;}
    public List<UserResponse> engineers(){return users.findByRole(Role.ENGINEER).stream().map(u->new UserResponse(u.getId(),u.getName(),u.getEmail(),u.getRole().name())).toList();}
}
