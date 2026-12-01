package com.tektra.Backend.domain.chat.dto;

import java.time.LocalDateTime;

public record AiConfigResponse(
        boolean configured,
        String provider,
        String model,
        LocalDateTime updatedAt
) {
}
