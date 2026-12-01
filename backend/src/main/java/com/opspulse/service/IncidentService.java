package com.opspulse.service;
import com.opspulse.dto.IncidentDtos.*;
import com.opspulse.enums.*;
import com.opspulse.model.*;
import com.opspulse.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;
@Service
public class IncidentService {
    private final IncidentRepository incidents; private final UserRepository users;
    public IncidentService(IncidentRepository incidents,UserRepository users){this.incidents=incidents;this.users=users;}
    private User user(String email){return users.findByEmail(email).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"User not found"));}
    private Incident find(Long id){return incidents.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Incident not found"));}
    private boolean elevated(User u){return u.getRole()==Role.ADMIN||u.getRole()==Role.ENGINEER;}
    private IncidentResponse dto(Incident i){return new IncidentResponse(i.getId(),i.getTitle(),i.getDescription(),i.getPriority(),i.getStatus(),i.getReporter().getId(),i.getReporter().getName(),i.getAssignee()==null?null:i.getAssignee().getId(),i.getAssignee()==null?null:i.getAssignee().getName(),i.getCreatedAt(),i.getUpdatedAt());}
    public List<IncidentResponse> all(String email){User u=user(email);List<Incident> list=elevated(u)?incidents.findAllByOrderByCreatedAtDesc():incidents.findByReporterIdOrderByCreatedAtDesc(u.getId());return list.stream().map(this::dto).toList();}
    public IncidentResponse get(Long id,String email){User u=user(email);Incident i=find(id);if(!elevated(u)&&!i.getReporter().getId().equals(u.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Not your incident");return dto(i);}
    public IncidentResponse create(IncidentRequest r,String email){User u=user(email);Incident i=new Incident();i.setTitle(r.title().trim());i.setDescription(r.description().trim());i.setPriority(r.priority()==null?Priority.MEDIUM:r.priority());i.setReporter(u);return dto(incidents.save(i));}
    public IncidentResponse update(Long id,IncidentRequest r,String email){User u=user(email);Incident i=find(id);if(!elevated(u)&&!i.getReporter().getId().equals(u.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Not allowed");i.setTitle(r.title().trim());i.setDescription(r.description().trim());if(r.priority()!=null)i.setPriority(r.priority());return dto(incidents.save(i));}
    public void delete(Long id,String email){User u=user(email);Incident i=find(id);if(u.getRole()!=Role.ADMIN&&!i.getReporter().getId().equals(u.getId()))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Not allowed");incidents.delete(i);}
    public IncidentResponse assign(Long id,Long engineerId){Incident i=find(id);User e=users.findById(engineerId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Engineer not found"));if(e.getRole()!=Role.ENGINEER)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Selected user is not an engineer");i.setAssignee(e);return dto(incidents.save(i));}
    public IncidentResponse status(Long id,StatusRequest r){Incident i=find(id);i.setStatus(r.status());return dto(incidents.save(i));}
}
