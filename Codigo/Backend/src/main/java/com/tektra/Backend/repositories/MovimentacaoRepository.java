package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.movimentacao.TipoOperacao;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public interface MovimentacaoRepository extends JpaRepository<Movimentacao, Long> {

    List<Movimentacao> findByRastreadorIdOrderByDataOperacaoDesc(String rastreadorId);

    java.util.Optional<Movimentacao> findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(String rastreadorId);

    List<Movimentacao> findTop100ByOrderByDataOperacaoDesc();

    Page<Movimentacao> findByKitIsNotNullOrderByDataOperacaoDesc(Pageable pageable);

    List<Movimentacao> findByDataFimContratoBetweenOrderByDataFimContratoAsc(
            LocalDate inicio,
            LocalDate fim
    );

    boolean existsByAgendamentoId(Long agendamentoId);

    @Query("""
            SELECT COUNT(m) > 0 FROM Movimentacao m WHERE
            m.rastreador.id = :rastreadorId AND
            m.evento = :evento AND
            m.dataOperacao >= :inicio AND
            m.dataOperacao < :fim
            """)
    boolean existsMovimentacaoNoPeriodo(
            @Param("rastreadorId") String rastreadorId,
            @Param("evento") Evento evento,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim
    );

    @EntityGraph(attributePaths = {"rastreador", "instalador", "kit", "agendamento"})
    @Query("""
            SELECT m FROM Movimentacao m WHERE
            m.dataOperacao >= :inicio AND
            m.dataOperacao < :fim AND
            (:tipoOperacao IS NULL OR m.tipoOperacao = :tipoOperacao) AND
            (:evento IS NULL OR m.evento = :evento) AND
            (:rastreadorId = '' OR m.rastreador.id LIKE CONCAT('%', :rastreadorId, '%')) AND
            (:cliente = '' OR m.cliente LIKE CONCAT('%', :cliente, '%'))
            """)
    Page<Movimentacao> search(
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim,
            @Param("tipoOperacao") TipoOperacao tipoOperacao,
            @Param("evento") Evento evento,
            @Param("rastreadorId") String rastreadorId,
            @Param("cliente") String cliente,
            Pageable pageable
    );

    @Query(value = """
            SELECT m.*
            FROM movimentacoes m
            INNER JOIN (
                SELECT rastreador_id, MAX(id) AS max_id
                FROM movimentacoes
                GROUP BY rastreador_id
            ) latest ON m.rastreador_id = latest.rastreador_id AND m.id = latest.max_id
            WHERE m.evento = 'MANUTENCAO'
            """, nativeQuery = true)
    List<Movimentacao> findRastreadoresComUltimaMovimentacaoManutencao();

    @Query("""
            SELECT m.rastreador.id, MIN(m.dataOperacao)
            FROM Movimentacao m
            WHERE m.evento IN :eventos
            GROUP BY m.rastreador.id
            HAVING MIN(m.dataOperacao) <= :limite
            """)
    List<Object[]> findRastreadoresComPrimeiraInstalacaoAntesDe(
            @Param("eventos") List<Evento> eventos,
            @Param("limite") LocalDateTime limite
    );

    boolean existsByRastreadorIdAndEventoAndDataOperacaoAfter(
            String rastreadorId,
            Evento evento,
            LocalDateTime dataOperacao
    );

    @Query("""
            SELECT COUNT(m) FROM Movimentacao m
            WHERE m.instalador.id = :instaladorId
            AND m.evento IN :eventos
            AND m.pagamentoInstaladorRealizado = false
            """)
    long countPagamentosEmAbertoByInstaladorId(
            @Param("instaladorId") java.util.UUID instaladorId,
            @Param("eventos") List<Evento> eventos
    );

    @Query("""
            SELECT m.instalador.id, COUNT(m) FROM Movimentacao m
            WHERE m.instalador IS NOT NULL
            AND m.evento IN :eventos
            AND m.pagamentoInstaladorRealizado = false
            GROUP BY m.instalador.id
            """)
    List<Object[]> countPagamentosEmAbertoPorInstalador(@Param("eventos") List<Evento> eventos);
}
