package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.ocorrencia.Ocorrencia;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface OcorrenciaRepository extends JpaRepository<Ocorrencia, Long> {

    Page<Ocorrencia> findAllByOrderByIdDesc(Pageable pageable);

    @Query("SELECT o FROM Ocorrencia o WHERE o.status.nome IN :nomes")
    List<Ocorrencia> findByStatus_NomeIn(@Param("nomes") List<String> nomes);

    List<Ocorrencia> findAllByOrderByIdDesc();

    List<Ocorrencia> findAllByOrderByIdAsc();

    @Query("""
            SELECT o FROM Ocorrencia o
            JOIN FETCH o.status
            JOIN FETCH o.tipoOcorrencia
            ORDER BY o.data DESC, o.id DESC
            """)
    List<Ocorrencia> findAllEnrichedOrderByIdAsc();

    List<Ocorrencia> findByStatus_IdOrderByIdAsc(Long statusId);

    @Query("""
            SELECT o FROM Ocorrencia o
            JOIN FETCH o.status
            JOIN FETCH o.tipoOcorrencia
            WHERE o.status.id = :statusId
            ORDER BY o.data DESC, o.id DESC
            """)
    List<Ocorrencia> findEnrichedByStatus_IdOrderByIdAsc(@Param("statusId") Long statusId);

    List<Ocorrencia> findByTipoOcorrencia_IdOrderByIdAsc(Long tipoId);

    @Query("""
            SELECT o FROM Ocorrencia o
            JOIN FETCH o.status
            JOIN FETCH o.tipoOcorrencia
            WHERE o.tipoOcorrencia.id = :tipoId
            ORDER BY o.data DESC, o.id DESC
            """)
    List<Ocorrencia> findEnrichedByTipoOcorrencia_IdOrderByIdAsc(@Param("tipoId") Long tipoId);

    List<Ocorrencia> findByData(LocalDate data);

    List<Ocorrencia> findByStatus_IdAndTipoOcorrencia_IdOrderByIdAsc(Long statusId, Long tipoId);

    @Query("""
            SELECT o FROM Ocorrencia o
            JOIN FETCH o.status
            JOIN FETCH o.tipoOcorrencia
            WHERE o.status.id = :statusId AND o.tipoOcorrencia.id = :tipoId
            ORDER BY o.data DESC, o.id DESC
            """)
    List<Ocorrencia> findEnrichedByStatus_IdAndTipoOcorrencia_IdOrderByIdAsc(
            @Param("statusId") Long statusId,
            @Param("tipoId") Long tipoId
    );

    List<Ocorrencia> findByStatus_IdAndTipoOcorrencia_IdAndData(Long statusId, Long tipoId, LocalDate data);
}
