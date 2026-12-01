package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.ocorrencia.Tipo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TipoOcorrenciaRepository extends JpaRepository<Tipo, Long> {
    Optional<Tipo> findByNome(String nome);
}