package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.acessorio.Acessorio;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AcessorioRepository extends JpaRepository<Acessorio, Long>, JpaSpecificationExecutor<Acessorio> {

    Page<Acessorio> findAllByOrderByIdAsc(Pageable pageable);

    List<Acessorio> findByRastreadorVinculadoOrderByUpdatedAtDesc(String rastreadorVinculado);

    List<Acessorio> findByRastreadorVinculado(String rastreadorVinculado);

    @Query("""
            SELECT a.id, a.categoria, a.nome, a.identificador, a.iccid, t.nome
            FROM Acessorio a
            LEFT JOIN a.tipoAcessorio t
            ORDER BY a.id ASC
            """)
    List<Object[]> findCamposOpcao();
}
