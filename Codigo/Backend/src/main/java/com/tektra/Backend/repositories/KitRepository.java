package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.equipamento.kit.Kit;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KitRepository extends JpaRepository<Kit, Long> {
    List<Kit> findByAtivoTrueOrderByNomeAsc();
}

