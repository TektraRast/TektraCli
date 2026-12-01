package com.tektra.Backend.domain.chat.dto;

import java.time.LocalDateTime;

public record SendChatMessageResponse(
        Long userMessageId,
        Long assistantMessageId,
        String answer,
        LocalDateTime createdAt
) {
}
