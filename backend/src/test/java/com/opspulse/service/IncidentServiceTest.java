
package com.opspulse.service;

import com.opspulse.dto.IncidentDtos.*;
import com.opspulse.enums.*;
import com.opspulse.model.*;
import com.opspulse.repository.*;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IncidentServiceTest {

    @Mock
    private IncidentRepository incidents;

    @Mock
    private UserRepository users;

    @InjectMocks
    private IncidentService service;

    @Test
    void employeeShouldSeeOnlyOwnIncidents() {
        User employee = mock(User.class);
        when(employee.getId()).thenReturn(1L);
        when(employee.getRole()).thenReturn(Role.EMPLOYEE);
        when(users.findByEmail("employee@test.com"))
                .thenReturn(Optional.of(employee));
        when(incidents.findByReporterIdOrderByCreatedAtDesc(1L))
                .thenReturn(List.of());

        assertTrue(service.all("employee@test.com").isEmpty());

        verify(incidents).findByReporterIdOrderByCreatedAtDesc(1L);
        verify(incidents, never()).findAllByOrderByCreatedAtDesc();
    }

    @Test
    void adminShouldSeeAllIncidents() {
        User admin = mock(User.class);
        when(admin.getRole()).thenReturn(Role.ADMIN);
        when(users.findByEmail("admin@test.com"))
                .thenReturn(Optional.of(admin));
        when(incidents.findAllByOrderByCreatedAtDesc())
                .thenReturn(List.of());

        assertTrue(service.all("admin@test.com").isEmpty());

        verify(incidents).findAllByOrderByCreatedAtDesc();
    }

    @Test
    void employeeShouldNotAccessAnotherEmployeesIncident() {
        User employee = mock(User.class);
        when(employee.getId()).thenReturn(1L);
        when(employee.getRole()).thenReturn(Role.EMPLOYEE);

        User reporter = mock(User.class);
        when(reporter.getId()).thenReturn(2L);

        Incident incident = new Incident();
        incident.setReporter(reporter);

        when(users.findByEmail("employee@test.com"))
                .thenReturn(Optional.of(employee));
        when(incidents.findById(10L))
                .thenReturn(Optional.of(incident));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.get(10L, "employee@test.com")
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
    }

    @Test
    void createIncidentShouldTrimTextAndUseDefaultPriority() {
        User employee = mock(User.class);
        when(employee.getId()).thenReturn(1L);
        when(employee.getName()).thenReturn("Test Employee");

        when(users.findByEmail("employee@test.com"))
                .thenReturn(Optional.of(employee));

        when(incidents.save(any(Incident.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        IncidentRequest request = new IncidentRequest(
                "  Server Down  ",
                "  Server is not responding  ",
                null
        );

        IncidentResponse response =
                service.create(request, "employee@test.com");

        assertEquals("Server Down", response.title());
        assertEquals("Server is not responding", response.description());
        assertEquals(Priority.MEDIUM, response.priority());
        assertEquals(IncidentStatus.OPEN, response.status());
        assertEquals("Test Employee", response.reporterName());
    }

    @Test
    void adminShouldBeAbleToDeleteIncident() {
        User admin = mock(User.class);
        when(admin.getRole()).thenReturn(Role.ADMIN);

        Incident incident = new Incident();

        when(users.findByEmail("admin@test.com"))
                .thenReturn(Optional.of(admin));
        when(incidents.findById(10L))
                .thenReturn(Optional.of(incident));

        service.delete(10L, "admin@test.com");

        verify(incidents).delete(incident);
    }

    @Test
    void assignmentShouldRejectNonEngineerUsers() {
        Incident incident = new Incident();

        User employee = mock(User.class);
        when(employee.getRole()).thenReturn(Role.EMPLOYEE);

        when(incidents.findById(10L))
                .thenReturn(Optional.of(incident));
        when(users.findById(2L))
                .thenReturn(Optional.of(employee));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.assign(10L, 2L)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(incidents, never()).save(any(Incident.class));
    }

    @Test
    void statusShouldBeUpdatedSuccessfully() {
        Incident incident = new Incident();

        User reporter = mock(User.class);
        when(reporter.getId()).thenReturn(1L);
        when(reporter.getName()).thenReturn("Test Employee");

        incident.setReporter(reporter);

        when(incidents.findById(10L))
                .thenReturn(Optional.of(incident));
        when(incidents.save(any(Incident.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        StatusRequest request =
                new StatusRequest(IncidentStatus.IN_PROGRESS);

        IncidentResponse response = service.status(10L, request);

        assertEquals(IncidentStatus.IN_PROGRESS, response.status());
        verify(incidents).save(incident);
    }
}
