package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface RastreadorRepository extends JpaRepository<Rastreador, String> {

    Page<Rastreador> findAllByOrderByUpdatedAtDesc(Pageable pageable);

    Page<Rastreador> findByStatus(StatusRastreador status, Pageable pageable);

    List<Rastreador> findByStatusOrderByIdAsc(StatusRastreador status);

    List<Rastreador> findByStatusIn(List<StatusRastreador> statuses);

    @Query("""
            SELECT r FROM Rastreador r WHERE
            (:status IS NULL OR r.status = :status) AND
            (:buscaId = '' OR r.id LIKE CONCAT('%', :buscaId, '%')) AND
            (:marca = '' OR r.marca LIKE CONCAT('%', :marca, '%')) AND
            (:modelo = '' OR r.modelo LIKE CONCAT('%', :modelo, '%')) AND
            (:configurado = '' OR r.configurado = :configurado)
            """)
    Page<Rastreador> search(
            @Param("status") StatusRastreador status,
            @Param("buscaId") String buscaId,
            @Param("marca") String marca,
            @Param("modelo") String modelo,
            @Param("configurado") String configurado,
            Pageable pageable
    );

    @Query("""
            SELECT r.id, r.marca, r.modelo
            FROM Rastreador r
            ORDER BY r.id ASC
            """)
    List<Object[]> findCamposOpcao();
}