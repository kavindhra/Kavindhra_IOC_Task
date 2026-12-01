package com.opspulse.repository;
import com.opspulse.model.Incident;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface IncidentRepository extends JpaRepository<Incident,Long> {
    List<Incident> findByReporterIdOrderByCreatedAtDesc(Long reporterId);
    List<Incident> findAllByOrderByCreatedAtDesc();
}
