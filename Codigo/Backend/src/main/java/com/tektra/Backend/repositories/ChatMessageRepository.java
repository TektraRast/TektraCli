package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.chat.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findBySessionIdOrderByCreatedAtAsc(UUID sessionId);

    List<ChatMessage> findTop8BySessionIdOrderByCreatedAtDesc(UUID sessionId);

    List<ChatMessage> findBySessionIdAndIdLessThanOrderByCreatedAtAsc(UUID sessionId, Long beforeId);

    void deleteBySessionId(UUID sessionId);
}
