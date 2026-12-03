
package com.opspulse.controller;

import com.opspulse.dto.IncidentDtos.*;
import com.opspulse.dto.AiIncidentDtos.AnalysisRequest;
import com.opspulse.dto.AiIncidentDtos.AnalysisResponse;

import com.opspulse.service.IncidentService;
import com.opspulse.service.GeminiIncidentAnalysisService;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentService service;
    private final GeminiIncidentAnalysisService aiService;

    public IncidentController(
            IncidentService service,
            GeminiIncidentAnalysisService aiService) {
        this.service = service;
        this.aiService = aiService;
    }

    @GetMapping
    public List<IncidentResponse> all(Authentication a) {
        return service.all(a.getName());
    }

    @GetMapping("/{id}")
    public IncidentResponse get(
            @PathVariable Long id,
            Authentication a) {
        return service.get(id, a.getName());
    }

    @PostMapping
    public IncidentResponse create(
            @Valid @RequestBody IncidentRequest r,
            Authentication a) {
        return service.create(r, a.getName());
    }

    @PutMapping("/{id}")
    public IncidentResponse update(
            @PathVariable Long id,
            @Valid @RequestBody IncidentRequest r,
            Authentication a) {
        return service.update(id, r, a.getName());
    }

    @DeleteMapping("/{id}")
    public void delete(
            @PathVariable Long id,
            Authentication a) {
        service.delete(id, a.getName());
    }

    @PutMapping("/{id}/assign/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    public IncidentResponse assign(
            @PathVariable Long id,
            @PathVariable Long userId) {
        return service.assign(id, userId);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','ENGINEER')")
    public IncidentResponse status(
            @PathVariable Long id,
            @Valid @RequestBody StatusRequest r) {
        return service.status(id, r);
    }

    // Gemini AI incident analysis
    @PostMapping("/ai/analyze")
    public AnalysisResponse analyzeIncident(
            @Valid @RequestBody AnalysisRequest request) {
        return aiService.analyze(request);
    }
}
