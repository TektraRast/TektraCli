package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.instalador.Instalador;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface InstaladorRepository extends JpaRepository<Instalador, UUID> {

    List<Instalador> findAllByOrderByUpdatedAtDesc();

    List<Instalador> findByAtivoTrueOrderByUpdatedAtDesc();

    List<Instalador> findAllByOrderByNomeCompletoAsc();

    List<Instalador> findByAtivoTrueOrderByNomeCompletoAsc();
}
