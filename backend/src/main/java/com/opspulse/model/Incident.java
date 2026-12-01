package com.opspulse.model;
import com.opspulse.enums.*;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity
@Table(name="incidents")
public class Incident {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
    @Column(nullable=false,length=140) private String title;
    @Column(nullable=false,length=3000) private String description;
    @Enumerated(EnumType.STRING) @Column(nullable=false) private Priority priority=Priority.MEDIUM;
    @Enumerated(EnumType.STRING) @Column(nullable=false) private IncidentStatus status=IncidentStatus.OPEN;
    @ManyToOne(fetch=FetchType.EAGER) @JoinColumn(name="reporter_id",nullable=false) private User reporter;
    @ManyToOne(fetch=FetchType.EAGER) @JoinColumn(name="assignee_id") private User assignee;
    @Column(nullable=false) private LocalDateTime createdAt=LocalDateTime.now();
    @Column(nullable=false) private LocalDateTime updatedAt=LocalDateTime.now();
    public Incident() {}
    @PreUpdate public void touch(){updatedAt=LocalDateTime.now();}
    public Long getId(){return id;} public String getTitle(){return title;} public void setTitle(String v){title=v;}
    public String getDescription(){return description;} public void setDescription(String v){description=v;}
    public Priority getPriority(){return priority;} public void setPriority(Priority v){priority=v;}
    public IncidentStatus getStatus(){return status;} public void setStatus(IncidentStatus v){status=v;}
    public User getReporter(){return reporter;} public void setReporter(User v){reporter=v;}
    public User getAssignee(){return assignee;} public void setAssignee(User v){assignee=v;}
    public LocalDateTime getCreatedAt(){return createdAt;} public LocalDateTime getUpdatedAt(){return updatedAt;}
}
