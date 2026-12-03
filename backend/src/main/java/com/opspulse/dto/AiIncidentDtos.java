
package com.opspulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public class AiIncidentDtos {

    public record AnalysisRequest(
            @NotBlank
            @Size(max = 140)
            String title,

            @NotBlank
            @Size(max = 3000)
            String description
    ) {}

    public record AnalysisResponse(
            String category,
            String suggestedPriority,
            String analysis,
            String likelyCause,
            List<String> troubleshootingSteps
    ) {}
}
