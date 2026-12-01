package com.tektra.Backend.domain.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendChatMessageRequest(
        @NotBlank(message = "A mensagem é obrigatória.")
        @Size(max = 8000, message = "Mensagem muito longa.")
        String message
) {
}
