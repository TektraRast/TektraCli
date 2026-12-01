package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.equipamento.Tipo;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TipoRepository extends JpaRepository<Tipo, Long> {
}

