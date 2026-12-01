package com.tektra.Backend.domain.alerta;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AlertaRepository extends JpaRepository<Alerta, Long> {
    List<Alerta> findAllByOrderByDataDescIdDesc();

    Page<Alerta> findAllByOrderByDataDescIdDesc(Pageable pageable);

    @Query("""
            SELECT COUNT(a) FROM alertas a WHERE
            LOWER(a.status) NOT LIKE '%resolvido%' AND LOWER(a.status) NOT LIKE '%fechado%'
            """)
    long countAbertos();

    List<Alerta> findByTituloAndSubtituloAndRastreadorAndCliente(
            String titulo,
            String subtitulo,
            String rastreador,
            String cliente
    );

    List<Alerta> findByTituloAndTipo(String titulo, String tipo);

    boolean existsByTituloAndSubtituloAndRastreadorAndClienteAndTipo(
            String titulo,
            String subtitulo,
            String rastreador,
            String cliente,
            String tipo
    );

    boolean existsByRastreadorAndTipoAndTitulo(String rastreador, String tipo, String titulo);
}
