package com.opspulse.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.genai.Client;
import com.google.genai.types.GenerateContentConfig;
import com.opspulse.dto.AiIncidentDtos.AnalysisRequest;
import com.opspulse.dto.AiIncidentDtos.AnalysisResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class GeminiIncidentAnalysisService {

    private static final Logger log =
            LoggerFactory.getLogger(GeminiIncidentAnalysisService.class);

    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;

    public GeminiIncidentAnalysisService(
            ObjectMapper objectMapper,
            @Value("${app.gemini.api-key:}") String apiKey,
            @Value("${app.gemini.model:gemini-3.8-flash}") String model) {

        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.model = model;
    }

    public AnalysisResponse analyze(AnalysisRequest request) {

        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Gemini API key is not configured."
            );
        }

        try {
            Client client = Client.builder()
                    .apiKey(apiKey)
                    .build();

            String prompt = """
                    You are an experienced IT incident management engineer.

                    Analyze the following incident and return a JSON object only.

                    Required JSON fields:
                    - category: incident category
                    - suggestedPriority: LOW, MEDIUM, HIGH, or CRITICAL
                    - analysis: short explanation of the incident
                    - likelyCause: most likely technical cause
                    - troubleshootingSteps: array of practical troubleshooting steps

                    Incident title:
                    %s

                    Incident description:
                    %s

                    Do not include Markdown or text outside the JSON object.
                    """.formatted(request.title(), request.description());

            GenerateContentConfig config = GenerateContentConfig.builder()
                    .responseMimeType("application/json")
                    .candidateCount(1)
                    .maxOutputTokens(1200)
                    .build();

            var response = client.models.generateContent(
                    model,
                    prompt,
                    config
            );

            String responseText = response.text();

            if (responseText == null || responseText.isBlank()) {
                throw new IllegalStateException(
                        "Gemini returned an empty response."
                );
            }

            return objectMapper.readValue(
                    responseText,
                    AnalysisResponse.class
            );

        } catch (Exception ex) {

            log.error("Gemini analysis failed ({}): {}",
                    ex.getClass().getSimpleName(),
                    ex.getMessage());

            String errorMessage = ex.getMessage() == null
                    ? ""
                    : ex.getMessage().toLowerCase();

            if (errorMessage.contains("429")
                    || errorMessage.contains("resource_exhausted")
                    || errorMessage.contains("quota")) {

                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "AI analysis quota exceeded. Please try again later."
                );
            }

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI incident analysis failed. Please try again."
            );
        }
    }
}