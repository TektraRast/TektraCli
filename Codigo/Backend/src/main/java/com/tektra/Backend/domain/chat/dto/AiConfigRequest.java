package com.tektra.Backend.domain.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AiConfigRequest(
        @NotBlank(message = "A chave da API é obrigatória.")
        @Size(min = 20, max = 500, message = "Chave da API inválida.")
        String apiKey,
        @Size(max = 100)
        String model,
        @Size(max = 50)
        String provider
) {
}
