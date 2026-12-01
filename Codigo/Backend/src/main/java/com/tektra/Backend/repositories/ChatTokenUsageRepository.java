package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.chat.ChatTokenUsage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.UUID;

public interface ChatTokenUsageRepository extends JpaRepository<ChatTokenUsage, Long> {
    void deleteBySessionId(UUID sessionId);

    @Query("SELECT COALESCE(SUM(u.totalTokens), 0) FROM ChatTokenUsage u WHERE u.createdAt >= :inicio")
    Long sumTotalTokensSince(@Param("inicio") LocalDateTime inicio);
}
