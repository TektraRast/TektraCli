package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.chat.AiProviderConfig;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AiProviderConfigRepository extends JpaRepository<AiProviderConfig, Long> {
    Optional<AiProviderConfig> findFirstByActiveTrueOrderByUpdatedAtDesc();
}
