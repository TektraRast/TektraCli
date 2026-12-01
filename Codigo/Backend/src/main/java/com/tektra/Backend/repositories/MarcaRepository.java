package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.equipamento.Marca;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarcaRepository extends JpaRepository<Marca, Long> {
}

