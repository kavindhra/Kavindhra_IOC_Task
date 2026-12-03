
package com.opspulse.dto;

import com.opspulse.enums.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;

public class IncidentDtos {

    public record IncidentRequest(
            @NotBlank
            @Size(max = 140)
            String title,

            @NotBlank
            @Size(max = 3000)
            String description,

            Priority priority
    ) {}

    public record StatusRequest(
            @NotNull
            IncidentStatus status
    ) {}

    public record IncidentResponse(
            Long id,
            String title,
            String description,
            Priority priority,
            IncidentStatus status,
            Long reporterId,
            String reporterName,
            Long assigneeId,
            String assigneeName,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}
}
