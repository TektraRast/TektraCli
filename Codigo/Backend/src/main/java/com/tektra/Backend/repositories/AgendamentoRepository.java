package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.agendamento.Agendamento;
import com.tektra.Backend.domain.agendamento.StatusAgendamento;
import com.tektra.Backend.domain.agendamento.TipoAgendamento;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AgendamentoRepository extends JpaRepository<Agendamento, Long> {

    @Query("""
            SELECT DISTINCT a FROM Agendamento a
            LEFT JOIN FETCH a.rastreador
            LEFT JOIN FETCH a.acessorio ac
            LEFT JOIN FETCH ac.tipoAcessorio
            LEFT JOIN FETCH a.kit
            LEFT JOIN FETCH a.instalador
            LEFT JOIN FETCH a.user
            ORDER BY a.updatedAt DESC, a.id DESC
            """)
    List<Agendamento> findAllEnrichedOrderByUpdatedAtDesc();

    @Query("""
            SELECT DISTINCT a FROM Agendamento a
            LEFT JOIN FETCH a.rastreador
            LEFT JOIN FETCH a.acessorio ac
            LEFT JOIN FETCH ac.tipoAcessorio
            LEFT JOIN FETCH a.kit
            LEFT JOIN FETCH a.instalador
            LEFT JOIN FETCH a.user
            ORDER BY a.dataAgendamento ASC, a.horarioInicio ASC
            """)
    List<Agendamento> findAllEnrichedOrderByDataAgendamentoAscHorarioInicioAsc();

    List<Agendamento> findAllByOrderByDataAgendamentoAscHorarioInicioAsc();

    Page<Agendamento> findAllByOrderByDataAgendamentoAscHorarioInicioAsc(Pageable pageable);

    Page<Agendamento> findByDataAgendamentoBetweenOrderByDataAgendamentoAscHorarioInicioAsc(
            LocalDate dataInicio,
            LocalDate dataFim,
            Pageable pageable
    );

    long countByDataAgendamentoBetween(LocalDate dataInicio, LocalDate dataFim);

    Page<Agendamento> findByKitIsNotNullOrderByDataAgendamentoAscHorarioInicioAsc(Pageable pageable);

    @Query("""
            SELECT a FROM Agendamento a WHERE
            a.dataAgendamento IS NULL OR a.dataAgendamento >= :hoje
            ORDER BY a.dataAgendamento ASC, a.horarioInicio ASC
            """)
    Page<Agendamento> findProximos(@Param("hoje") LocalDate hoje, Pageable pageable);

    @Query("""
            SELECT COUNT(a) FROM Agendamento a WHERE
            a.dataAgendamento IS NULL OR a.dataAgendamento >= :hoje
            """)
    long countProximos(@Param("hoje") LocalDate hoje);

    List<Agendamento> findByDataAgendamentoBetweenOrderByDataAgendamentoAscHorarioInicioAsc(
            LocalDate dataInicio,
            LocalDate dataFim
    );

    List<Agendamento> findByRastreadorIdOrderByDataAgendamentoAscHorarioInicioAsc(String rastreadorId);

    List<Agendamento> findByAcessorioIdOrderByDataAgendamentoAscHorarioInicioAsc(Long acessorioId);

    List<Agendamento> findByInstaladorIdOrderByDataAgendamentoAscHorarioInicioAsc(java.util.UUID instaladorId);

    List<Agendamento> findByTipoAgendamentoOrderByDataAgendamentoAscHorarioInicioAsc(TipoAgendamento tipoAgendamento);

    List<Agendamento> findByStatusOrderByDataAgendamentoAscHorarioInicioAsc(StatusAgendamento status);

    List<Agendamento> findByStatusAndDataAgendamentoBeforeOrderByDataAgendamentoAscHorarioInicioAsc(
            StatusAgendamento status,
            LocalDate dataAgendamento
    );

    Optional<Agendamento> findFirstByRastreadorIdAndTipoAgendamentoAndStatusOrderByDataAgendamentoAscHorarioInicioAsc(
            String rastreadorId,
            TipoAgendamento tipoAgendamento,
            StatusAgendamento status
    );
}
