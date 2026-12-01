package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.ocorrencia.Status;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StatusRepository extends JpaRepository<Status, Long> {
    Optional<Status> findByNome(String nome);
}