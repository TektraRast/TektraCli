package com.tektra.Backend.services;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;
import com.tektra.Backend.domain.agendamento.StatusAgendamento;
import com.tektra.Backend.domain.agendamento.TipoAgendamento;
import com.tektra.Backend.domain.movimentacao.EstadoEquipamentoRetirada;
import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.movimentacao.TipoContrato;
import com.tektra.Backend.domain.movimentacao.TipoOperacao;
import com.tektra.Backend.domain.movimentacao.dto.MovimentacaoRequest;
import com.tektra.Backend.domain.movimentacao.dto.MovimentacaoResponse;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.infra.security.AuditoriaSessao;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.AgendamentoRepository;
import com.tektra.Backend.repositories.InstaladorRepository;
import com.tektra.Backend.repositories.KitRepository;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class MovimentacaoService {
    private static final ZoneId TIME_ZONE_SP = ZoneId.of("America/Sao_Paulo");

    public static final List<Evento> EVENTOS_PAGAVEIS_INSTALADOR = List.of(
            Evento.INSTALACAO,
            Evento.MANUTENCAO,
            Evento.RETIRADA
    );

    private final MovimentacaoRepository movimentacaoRepository;
    private final RastreadorRepository rastreadorRepository;
    private final InstaladorRepository instaladorRepository;
    private final KitRepository kitRepository;
    private final AcessorioRepository acessorioRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final OcorrenciaService ocorrenciaService;
    private final AlertaService alertaService;
    private final ContratoService contratoService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public MovimentacaoService(
            MovimentacaoRepository movimentacaoRepository,
            RastreadorRepository rastreadorRepository,
            InstaladorRepository instaladorRepository,
            KitRepository kitRepository,
            AcessorioRepository acessorioRepository,
            AgendamentoRepository agendamentoRepository,
            OcorrenciaService ocorrenciaService,
            AlertaService alertaService,
            ContratoService contratoService
    ) {
        this.movimentacaoRepository = movimentacaoRepository;
        this.rastreadorRepository = rastreadorRepository;
        this.instaladorRepository = instaladorRepository;
        this.kitRepository = kitRepository;
        this.acessorioRepository = acessorioRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.ocorrenciaService = ocorrenciaService;
        this.alertaService = alertaService;
        this.contratoService = contratoService;
    }

    @Transactional(readOnly = true)
    public MovimentacaoResponse buscarPorId(Long id) {
        return MovimentacaoResponse.from(buscarMovimentacao(id));
    }

    @Transactional
    public MovimentacaoResponse registrarPagamentoInstalador(Long id, boolean realizado) {
        Movimentacao mov = buscarMovimentacao(id);
        if (mov.getInstalador() == null) {
            throw new IllegalArgumentException("Movimentação sem instalador vinculado.");
        }
        if (!EVENTOS_PAGAVEIS_INSTALADOR.contains(mov.getEvento())) {
            throw new IllegalArgumentException("Este tipo de movimentação não gera pagamento ao instalador.");
        }
        mov.setPagamentoInstaladorRealizado(realizado);
        if (realizado) {
            mov.setPagamentoInstaladorEm(LocalDateTime.now(TIME_ZONE_SP));
            mov.setPagamentoInstaladorPor(obterNomeUsuarioLogado());
        } else {
            mov.setPagamentoInstaladorEm(null);
            mov.setPagamentoInstaladorPor(null);
        }
        mov.setUpdatedBy(AuditoriaSessao.loginOuSistema());
        return MovimentacaoResponse.from(movimentacaoRepository.save(mov));
    }

    @Transactional
    public MovimentacaoResponse criar(MovimentacaoRequest req) {
        validarCamposObrigatorios(req);

        Rastreador rastreador = buscarRastreador(req.rastreadorId());
        TipoOperacao tipoOp = parseTipoOperacao(req.tipoOperacao());
        Evento eventoEnum = parseEvento(req.evento());

        Movimentacao mov = new Movimentacao();
        mov.setRastreador(rastreador);
        mov.setTipoOperacao(tipoOp);
        mov.setEvento(eventoEnum);
        mov.setDataOperacao(LocalDateTime.now(TIME_ZONE_SP));
        aplicarCamposEditaveis(mov, req);

        aplicarEfeitosCriacao(mov, rastreador, eventoEnum, req);
        String quem = AuditoriaSessao.loginOuSistema();
        mov.setCreatedBy(quem);
        mov.setUpdatedBy(quem);

        Movimentacao salva = movimentacaoRepository.save(mov);

        if (eventoEnum == Evento.MANUTENCAO) {
            alertaService.criarAlertaEquipamentoEmManutencao(salva);
        }
        contratoService.processarContratoRastreador(rastreador.getId());
        alertaService.gerarAlertasAutomaticos(false);

        return MovimentacaoResponse.from(salva);
    }

    @Transactional
    public MovimentacaoResponse atualizar(Long id, MovimentacaoRequest req) {
        exigirAdmin();
        validarCamposObrigatorios(req);

        Movimentacao mov = buscarMovimentacao(id);
        String rastreadorAnteriorId = mov.getRastreador().getId();

        Rastreador rastreador = buscarRastreador(req.rastreadorId());
        TipoOperacao tipoOp = parseTipoOperacao(req.tipoOperacao());
        Evento eventoEnum = parseEvento(req.evento());

        mov.setRastreador(rastreador);
        mov.setTipoOperacao(tipoOp);
        mov.setEvento(eventoEnum);
        aplicarCamposEditaveis(mov, req);

        validarEfeitosEdicao(mov, rastreador, eventoEnum, req);
        mov.setUpdatedBy(AuditoriaSessao.loginOuSistema());

        Movimentacao salva = movimentacaoRepository.save(mov);

        atualizarAcessoriosInstalacaoSeNecessario(salva, req);

        recalcularEstadoRastreador(rastreadorAnteriorId);
        if (!rastreadorAnteriorId.equals(rastreador.getId())) {
            recalcularEstadoRastreador(rastreador.getId());
        }
        alertaService.gerarAlertasAutomaticos(false);

        return MovimentacaoResponse.from(salva);
    }

    @Transactional
    public void excluir(Long id) {
        exigirAdmin();

        Movimentacao mov = buscarMovimentacao(id);
        String rastreadorId = mov.getRastreador().getId();
        movimentacaoRepository.delete(mov);
        recalcularEstadoRastreador(rastreadorId);
        alertaService.gerarAlertasAutomaticos(false);
    }

    public void recalcularEstadoRastreador(String rastreadorId) {
        Rastreador rastreador = rastreadorRepository.findById(rastreadorId).orElse(null);
        if (rastreador == null) {
            return;
        }

        Optional<Movimentacao> ultimaOpt = movimentacaoRepository
                .findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(rastreadorId);

        if (ultimaOpt.isEmpty()) {
            rastreador.setStatus(StatusRastreador.DISPONIVEL);
            desvincularAcessorios(rastreadorId);
            rastreadorRepository.save(rastreador);
            return;
        }

        Movimentacao ultima = ultimaOpt.get();
        StatusRastreador novoStatus = resolverStatusPorUltimaMovimentacao(ultima);
        novoStatus = ajustarStatusAgendamentoRetirada(rastreadorId, novoStatus);

        if (ultima.getEvento() == Evento.RETIRADA && Boolean.TRUE.equals(ultima.getEquipamentoRecuperado())) {
            desvincularAcessorios(rastreadorId);
        }

        rastreador.setStatus(novoStatus);
        rastreadorRepository.save(rastreador);
        contratoService.processarContratoRastreador(rastreadorId);
    }

    private void validarCamposObrigatorios(MovimentacaoRequest req) {
        if (req.rastreadorId() == null || req.rastreadorId().isBlank()) {
            throw new IllegalArgumentException("rastreadorId é obrigatório.");
        }
        if (req.cliente() == null || req.cliente().isBlank()) {
            throw new IllegalArgumentException("cliente é obrigatório.");
        }
        if (req.tipoOperacao() == null || req.tipoOperacao().isBlank()) {
            throw new IllegalArgumentException("tipoOperacao é obrigatório.");
        }
        if (req.evento() == null || req.evento().isBlank()) {
            throw new IllegalArgumentException("evento é obrigatório.");
        }
    }

    private void aplicarCamposEditaveis(Movimentacao mov, MovimentacaoRequest req) {
        mov.setCliente(req.cliente().trim());
        mov.setVeiculo(req.veiculo());
        mov.setPlaca(req.placa());

        String responsavel = req.responsavel();
        if (responsavel == null || responsavel.isBlank()) {
            responsavel = obterNomeUsuarioLogado();
        }
        mov.setResponsavel(responsavel);
        mov.setObservacoes(req.observacoes());

        mov.setInstalador(null);
        if (req.instaladorId() != null && !req.instaladorId().isBlank()) {
            try {
                UUID instaladorUuid = UUID.fromString(req.instaladorId());
                instaladorRepository.findById(instaladorUuid).ifPresent(mov::setInstalador);
            } catch (Exception ignored) {
            }
        }

        mov.setKit(null);
        if (req.kitId() != null) {
            kitRepository.findById(req.kitId()).ifPresent(mov::setKit);
        }

        mov.setTipoContrato(null);
        mov.setDuracaoMeses(null);
        mov.setDataInicioContrato(null);
        mov.setDataFimContrato(null);

        if (req.tipoContrato() != null && !req.tipoContrato().isBlank()) {
            try {
                mov.setTipoContrato(TipoContrato.valueOf(req.tipoContrato().trim().toUpperCase()));
            } catch (Exception ignored) {
            }
        }

        if (mov.getTipoContrato() == TipoContrato.PADRAO) {
            LocalDate hoje = LocalDate.now(TIME_ZONE_SP);
            mov.setDuracaoMeses(12);
            mov.setDataInicioContrato(hoje);
            mov.setDataFimContrato(hoje.plusMonths(12));
        } else if (mov.getTipoContrato() == TipoContrato.CUSTOMIZADO && req.duracaoMeses() != null) {
            mov.setDuracaoMeses(req.duracaoMeses());
            if (req.dataInicioContrato() != null) {
                try {
                    mov.setDataInicioContrato(LocalDate.parse(req.dataInicioContrato()));
                } catch (Exception ignored) {
                }
            }
            if (req.dataFimContrato() != null) {
                try {
                    mov.setDataFimContrato(LocalDate.parse(req.dataFimContrato()));
                } catch (Exception ignored) {
                }
            } else if (mov.getDataInicioContrato() != null) {
                mov.setDataFimContrato(mov.getDataInicioContrato().plusMonths(req.duracaoMeses()));
            }
        }

        mov.setEquipamentoRecuperado(null);
        mov.setEstadoEquipamento(null);
        mov.setAcessoriosDevolvidos(null);
        mov.setAgendamento(null);

        if (mov.getEvento() == Evento.RETIRADA) {
            mov.setEquipamentoRecuperado(req.equipamentoRecuperado());
            mov.setEstadoEquipamento(req.estadoEquipamento());
            mov.setAcessoriosDevolvidos(req.acessoriosDevolvidos());

            if (req.agendamentoId() != null) {
                agendamentoRepository.findById(req.agendamentoId()).ifPresent(mov::setAgendamento);
            }
        }
    }

    private void aplicarEfeitosCriacao(Movimentacao mov, Rastreador rastreador, Evento eventoEnum, MovimentacaoRequest req) {
        if (eventoEnum == Evento.INSTALACAO) {
            validarInstalacao(rastreador, null);
            vincularAcessoriosInstalacao(rastreador, req.acessoriosIds());
            rastreador.setStatus(StatusRastreador.EM_USO);
            rastreadorRepository.save(rastreador);
        } else if (eventoEnum == Evento.MANUTENCAO) {
            if (!rastreadorDisponivelParaManutencao(rastreador, null)) {
                throw new IllegalArgumentException(
                        "Rastreador não está disponível para manutenção. O equipamento já está em manutenção ou aguardando retirada.");
            }
            rastreador.setStatus(StatusRastreador.EM_MANUTENCAO);
            rastreadorRepository.save(rastreador);
        } else if (eventoEnum == Evento.TRANSFERENCIA) {
            if (!rastreadorEmCampo(rastreador, null)) {
                throw new IllegalArgumentException(
                        "Rastreador não está instalado em campo. Selecione um equipamento em uso.");
            }
            if (rastreador.getStatus() == null || rastreador.getStatus() == StatusRastreador.DISPONIVEL) {
                rastreador.setStatus(StatusRastreador.EM_USO);
                rastreadorRepository.save(rastreador);
            }
        } else if (eventoEnum == Evento.RETIRADA) {
            aplicarEfeitosRetirada(mov, rastreador, req);
        }
    }

    private void validarEfeitosEdicao(Movimentacao mov, Rastreador rastreador, Evento eventoEnum, MovimentacaoRequest req) {
        Long movimentacaoId = mov.getId();

        if (eventoEnum == Evento.INSTALACAO) {
            validarInstalacao(rastreador, movimentacaoId);
            validarAcessoriosDisponiveis(req.acessoriosIds(), rastreador.getId());
        } else if (eventoEnum == Evento.MANUTENCAO) {
            if (!rastreadorDisponivelParaManutencao(rastreador, movimentacaoId)) {
                throw new IllegalArgumentException(
                        "Rastreador não está disponível para manutenção. O equipamento já está em manutenção ou aguardando retirada.");
            }
        } else if (eventoEnum == Evento.TRANSFERENCIA) {
            if (!rastreadorEmCampo(rastreador, movimentacaoId)) {
                throw new IllegalArgumentException(
                        "Rastreador não está instalado em campo. Selecione um equipamento em uso.");
            }
        } else if (eventoEnum == Evento.RETIRADA) {
            if (req.acessoriosDevolvidos() != null && Boolean.TRUE.equals(req.equipamentoRecuperado())) {
                List<Acessorio> vinculados = acessorioRepository.findByRastreadorVinculado(rastreador.getId());
                List<String> nomesNaoDevolvidos = calcularAcessoriosNaoDevolvidos(vinculados, req.acessoriosDevolvidos());
                if (!nomesNaoDevolvidos.isEmpty()) {
                    criarOcorrenciaAcessoriosNaoDevolvidos(mov, nomesNaoDevolvidos);
                }
            }
        }
    }

    private void atualizarAcessoriosInstalacaoSeNecessario(Movimentacao mov, MovimentacaoRequest req) {
        if (mov.getEvento() != Evento.INSTALACAO) {
            return;
        }

        Optional<Movimentacao> ultimaOpt = movimentacaoRepository
                .findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(mov.getRastreador().getId());
        if (ultimaOpt.isEmpty() || !ultimaOpt.get().getId().equals(mov.getId())) {
            return;
        }

        List<Long> ids = req.acessoriosIds() != null ? req.acessoriosIds() : List.of();
        desvincularAcessorios(mov.getRastreador().getId());
        if (!ids.isEmpty()) {
            vincularAcessoriosInstalacao(mov.getRastreador(), ids);
        }
    }

    private void aplicarEfeitosRetirada(Movimentacao mov, Rastreador rastreador, MovimentacaoRequest req) {
        if (Boolean.FALSE.equals(req.equipamentoRecuperado())) {
            EstadoEquipamentoRetirada estadoNaoRecuperado = EstadoEquipamentoRetirada.from(req.estadoEquipamento());
            if (estadoNaoRecuperado == EstadoEquipamentoRetirada.DANIFICADO) {
                rastreador.setStatus(StatusRastreador.DANIFICADO);
                rastreadorRepository.save(rastreador);
                alertaService.criarAlertaEquipamentoDanificado(rastreador, mov);
                return;
            }
            rastreador.setStatus(StatusRastreador.NAO_RECUPERADO);
            rastreadorRepository.save(rastreador);
            criarOcorrenciaRastreadorNaoDevolvido(mov, rastreador);
            return;
        }

        if (!Boolean.TRUE.equals(req.equipamentoRecuperado())) {
            return;
        }

        EstadoEquipamentoRetirada estado = EstadoEquipamentoRetirada.from(req.estadoEquipamento());
        if (estado == null) {
            throw new IllegalArgumentException(
                    "Selecione o estado do equipamento recuperado (bom estado, precisa de manutenção ou danificado).");
        }

        StatusRastreador novoStatus = resolverStatusPorEstadoRetirada(estado);
        rastreador.setStatus(novoStatus);
        rastreadorRepository.save(rastreador);

        List<Acessorio> acessoriosVinculados = acessorioRepository.findByRastreadorVinculado(rastreador.getId());
        List<String> nomesNaoDevolvidos = calcularAcessoriosNaoDevolvidos(acessoriosVinculados, req.acessoriosDevolvidos());

        for (Acessorio acessorio : acessoriosVinculados) {
            acessorio.setRastreadorVinculado(null);
            acessorio.setStatus(StatusAcessorio.EM_ESTOQUE);
        }
        if (!acessoriosVinculados.isEmpty()) {
            acessorioRepository.saveAll(acessoriosVinculados);
        }

        if (!nomesNaoDevolvidos.isEmpty()) {
            criarOcorrenciaAcessoriosNaoDevolvidos(mov, nomesNaoDevolvidos);
        }

        switch (estado) {
            case PRECISA_MANUTENCAO -> alertaService.criarAlertaEquipamentoPrecisaManutencao(rastreador, mov);
            case DANIFICADO -> alertaService.criarAlertaEquipamentoDanificado(rastreador, mov);
            default -> { }
        }
    }

    private StatusRastreador resolverStatusPorEstadoRetirada(EstadoEquipamentoRetirada estado) {
        return switch (estado) {
            case BOM_ESTADO -> StatusRastreador.DISPONIVEL;
            case PRECISA_MANUTENCAO -> StatusRastreador.PRECISA_MANUTENCAO;
            case DANIFICADO -> StatusRastreador.DANIFICADO;
        };
    }

    private void validarInstalacao(Rastreador rastreador, Long movimentacaoIdEdicao) {
        if (!"Sim".equalsIgnoreCase(rastreador.getConfigurado())) {
            throw new IllegalArgumentException(
                    "Rastreador não está configurado. Apenas equipamentos marcados como configurados podem ser instalados.");
        }
        if (!rastreadorDisponivelParaInstalacao(rastreador, movimentacaoIdEdicao)) {
            throw new IllegalArgumentException(
                    "Rastreador não está disponível para instalação. O equipamento já está em uso ou aguardando retirada.");
        }
    }

    private void validarAcessoriosDisponiveis(List<Long> acessoriosIds, String rastreadorIdAtual) {
        if (acessoriosIds == null || acessoriosIds.isEmpty()) {
            return;
        }
        List<Acessorio> acessorios = acessorioRepository.findAllById(acessoriosIds);
        for (Acessorio a : acessorios) {
            boolean vinculadoOutro = a.getRastreadorVinculado() != null
                    && !a.getRastreadorVinculado().isBlank()
                    && !a.getRastreadorVinculado().equals(rastreadorIdAtual);
            if (a.getStatus() == StatusAcessorio.EM_USO && vinculadoOutro) {
                throw new IllegalArgumentException("Acessório já está em uso: " + resolverNomeAcessorio(a));
            }
        }
    }

    private void vincularAcessoriosInstalacao(Rastreador rastreador, List<Long> acessoriosIds) {
        if (acessoriosIds == null || acessoriosIds.isEmpty()) {
            return;
        }
        List<Acessorio> acessoriosParaVincular = acessorioRepository.findAllById(acessoriosIds);
        for (Acessorio a : acessoriosParaVincular) {
            boolean vinculadoOutro = a.getRastreadorVinculado() != null
                    && !a.getRastreadorVinculado().isBlank()
                    && !a.getRastreadorVinculado().equals(rastreador.getId());
            if (a.getStatus() == StatusAcessorio.EM_USO && vinculadoOutro) {
                throw new IllegalArgumentException("Acessório já está em uso: " + resolverNomeAcessorio(a));
            }
        }
        for (Acessorio a : acessoriosParaVincular) {
            a.setRastreadorVinculado(rastreador.getId());
            a.setStatus(StatusAcessorio.EM_USO);
        }
        acessorioRepository.saveAll(acessoriosParaVincular);
    }

    private void desvincularAcessorios(String rastreadorId) {
        List<Acessorio> vinculados = acessorioRepository.findByRastreadorVinculado(rastreadorId);
        for (Acessorio acessorio : vinculados) {
            acessorio.setRastreadorVinculado(null);
            acessorio.setStatus(StatusAcessorio.EM_ESTOQUE);
        }
        if (!vinculados.isEmpty()) {
            acessorioRepository.saveAll(vinculados);
        }
    }

    private StatusRastreador resolverStatusPorUltimaMovimentacao(Movimentacao ultima) {
        return switch (ultima.getEvento()) {
            case INSTALACAO, TRANSFERENCIA -> StatusRastreador.EM_USO;
            case MANUTENCAO -> StatusRastreador.EM_MANUTENCAO;
            case RETIRADA -> {
                if (Boolean.FALSE.equals(ultima.getEquipamentoRecuperado())) {
                    EstadoEquipamentoRetirada estadoNaoRecuperado = EstadoEquipamentoRetirada.from(ultima.getEstadoEquipamento());
                    if (estadoNaoRecuperado == EstadoEquipamentoRetirada.DANIFICADO) {
                        yield StatusRastreador.DANIFICADO;
                    }
                    yield StatusRastreador.NAO_RECUPERADO;
                }
                if (Boolean.TRUE.equals(ultima.getEquipamentoRecuperado())) {
                    EstadoEquipamentoRetirada estado = EstadoEquipamentoRetirada.from(ultima.getEstadoEquipamento());
                    if (estado != null) {
                        yield resolverStatusPorEstadoRetirada(estado);
                    }
                    yield StatusRastreador.DISPONIVEL;
                }
                yield StatusRastreador.DISPONIVEL;
            }
        };
    }

    private StatusRastreador ajustarStatusAgendamentoRetirada(String rastreadorId, StatusRastreador statusCalculado) {
        if (statusCalculado != StatusRastreador.EM_USO
                && statusCalculado != StatusRastreador.AGUARDANDO_RETIRADA) {
            return statusCalculado;
        }
        boolean temRetiradaAgendada = agendamentoRepository
                .findFirstByRastreadorIdAndTipoAgendamentoAndStatusOrderByDataAgendamentoAscHorarioInicioAsc(
                        rastreadorId,
                        TipoAgendamento.RETIRADA,
                        StatusAgendamento.AGENDADO
                )
                .isPresent();
        if (temRetiradaAgendada) {
            return StatusRastreador.RETIRADA_AGENDADA;
        }
        return statusCalculado;
    }

    private boolean rastreadorDisponivelParaInstalacao(Rastreador rastreador, Long movimentacaoIdIgnorar) {
        StatusRastreador status = rastreador.getStatus();
        if (status == StatusRastreador.EM_USO
                || status == StatusRastreador.EM_MANUTENCAO
                || status == StatusRastreador.PRECISA_MANUTENCAO
                || status == StatusRastreador.DANIFICADO
                || status == StatusRastreador.AGUARDANDO_RETIRADA
                || status == StatusRastreador.RETIRADA_AGENDADA
                || status == StatusRastreador.CONTRATO_VENCIDO
                || status == StatusRastreador.NAO_RECUPERADO) {
            return pertenceUltimaMovimentacao(rastreador.getId(), movimentacaoIdIgnorar, Evento.INSTALACAO);
        }

        if (status == StatusRastreador.DISPONIVEL) {
            return true;
        }

        Optional<Movimentacao> ultimaOpt = movimentacaoRepository
                .findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(rastreador.getId());
        if (ultimaOpt.isEmpty()) {
            return true;
        }

        Movimentacao ultima = ultimaOpt.get();
        if (movimentacaoIdIgnorar != null && ultima.getId().equals(movimentacaoIdIgnorar)) {
            return true;
        }

        if (ultima.getEvento() == Evento.RETIRADA) {
            return Boolean.TRUE.equals(ultima.getEquipamentoRecuperado());
        }

        return false;
    }

    private boolean rastreadorDisponivelParaManutencao(Rastreador rastreador, Long movimentacaoIdIgnorar) {
        StatusRastreador status = rastreador.getStatus();
        if (status == StatusRastreador.EM_MANUTENCAO
                || status == StatusRastreador.DANIFICADO
                || status == StatusRastreador.AGUARDANDO_RETIRADA
                || status == StatusRastreador.RETIRADA_AGENDADA) {
            return pertenceUltimaMovimentacao(rastreador.getId(), movimentacaoIdIgnorar, Evento.MANUTENCAO);
        }
        if (status == StatusRastreador.PRECISA_MANUTENCAO) {
            return true;
        }
        if (status == StatusRastreador.EM_USO || status == StatusRastreador.DISPONIVEL
                || status == StatusRastreador.CONTRATO_VENCIDO) {
            return true;
        }
        return rastreadorEmCampo(rastreador, movimentacaoIdIgnorar);
    }

    private boolean rastreadorEmCampo(Rastreador rastreador, Long movimentacaoIdIgnorar) {
        StatusRastreador status = rastreador.getStatus();
        if (status == StatusRastreador.EM_MANUTENCAO
                || status == StatusRastreador.PRECISA_MANUTENCAO
                || status == StatusRastreador.DANIFICADO
                || status == StatusRastreador.DISPONIVEL) {
            return false;
        }
        if (status == StatusRastreador.EM_USO
                || status == StatusRastreador.CONTRATO_VENCIDO
                || status == StatusRastreador.NAO_RECUPERADO
                || status == StatusRastreador.AGUARDANDO_RETIRADA
                || status == StatusRastreador.RETIRADA_AGENDADA) {
            return true;
        }

        Optional<Movimentacao> ultimaOpt = movimentacaoRepository
                .findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(rastreador.getId());
        if (ultimaOpt.isEmpty()) {
            return false;
        }

        Movimentacao ultima = ultimaOpt.get();
        if (movimentacaoIdIgnorar != null && ultima.getId().equals(movimentacaoIdIgnorar)) {
            return ultima.getEvento() == Evento.INSTALACAO
                    || ultima.getEvento() == Evento.MANUTENCAO
                    || ultima.getEvento() == Evento.TRANSFERENCIA
                    || (ultima.getEvento() == Evento.RETIRADA && Boolean.FALSE.equals(ultima.getEquipamentoRecuperado()));
        }

        if (ultima.getEvento() == Evento.RETIRADA) {
            return Boolean.FALSE.equals(ultima.getEquipamentoRecuperado());
        }

        return ultima.getEvento() == Evento.INSTALACAO
                || ultima.getEvento() == Evento.MANUTENCAO
                || ultima.getEvento() == Evento.TRANSFERENCIA;
    }

    private boolean pertenceUltimaMovimentacao(String rastreadorId, Long movimentacaoIdIgnorar, Evento evento) {
        if (movimentacaoIdIgnorar == null) {
            return false;
        }
        return movimentacaoRepository
                .findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(rastreadorId)
                .map(ultima -> ultima.getId().equals(movimentacaoIdIgnorar) && ultima.getEvento() == evento)
                .orElse(false);
    }

    private Movimentacao buscarMovimentacao(Long id) {
        return movimentacaoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Movimentação não encontrada."));
    }

    private Rastreador buscarRastreador(String rastreadorId) {
        return rastreadorRepository.findById(rastreadorId)
                .orElseThrow(() -> new IllegalArgumentException("Rastreador não encontrado: " + rastreadorId));
    }

    private TipoOperacao parseTipoOperacao(String value) {
        try {
            return TipoOperacao.valueOf(value.trim().toUpperCase());
        } catch (Exception e) {
            throw new IllegalArgumentException("tipoOperacao inválido. Use VENDIDO ou COMODATO.");
        }
    }

    private Evento parseEvento(String value) {
        try {
            return Evento.valueOf(value.trim().toUpperCase());
        } catch (Exception e) {
            throw new IllegalArgumentException("evento inválido. Use INSTALACAO, MANUTENCAO, RETIRADA ou TRANSFERENCIA.");
        }
    }

    private void exigirAdmin() {
        User user = obterUsuarioLogado();
        if (user.getRole() != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Apenas administradores podem realizar esta operação.");
        }
    }

    private User obterUsuarioLogado() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            return user;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário autenticado não encontrado.");
    }

    private String obterNomeUsuarioLogado() {
        try {
            return obterUsuarioLogado().getName();
        } catch (Exception ignored) {
            return "Sistema";
        }
    }

    private List<String> calcularAcessoriosNaoDevolvidos(List<Acessorio> vinculados, String acessoriosDevolvidosJson) {
        if (vinculados.isEmpty()) return List.of();
        if (acessoriosDevolvidosJson == null || acessoriosDevolvidosJson.isBlank()) {
            List<String> todos = new ArrayList<>();
            for (Acessorio a : vinculados) {
                todos.add(resolverNomeAcessorio(a));
            }
            return todos;
        }
        try {
            List<String> devolvidos = objectMapper.readValue(acessoriosDevolvidosJson, new TypeReference<>() {});
            List<String> naoDevolvidos = new ArrayList<>();
            for (Acessorio a : vinculados) {
                String idStr = String.valueOf(a.getId());
                String nome = resolverNomeAcessorio(a);
                boolean devolvido = devolvidos.contains(idStr) || devolvidos.contains(nome);
                if (!devolvido) {
                    naoDevolvidos.add(nome);
                }
            }
            return naoDevolvidos;
        } catch (Exception e) {
            return List.of();
        }
    }

    private String resolverNomeAcessorio(Acessorio a) {
        if (a.getTipoAcessorio() != null && a.getTipoAcessorio().getNome() != null) return a.getTipoAcessorio().getNome();
        if (a.getNome() != null) return a.getNome();
        return String.valueOf(a.getId());
    }

    private void criarOcorrenciaAcessoriosNaoDevolvidos(Movimentacao mov, List<String> nomesNaoDevolvidos) {
        try {
            String descricao = "Acessórios não devolvidos na retirada: " + String.join(", ", nomesNaoDevolvidos)
                    + ". Rastreador: " + (mov.getRastreador() != null ? mov.getRastreador().getId() : "N/A")
                    + ". Cliente: " + mov.getCliente()
                    + ". Placa: " + (mov.getPlaca() != null ? mov.getPlaca() : "N/A");

            String instaladorNome = mov.getInstalador() != null ? mov.getInstalador().getNomeCompleto() : null;
            String placaVeiculo = mov.getPlaca() != null ? mov.getPlaca() : "SEM_PLACA";

            ocorrenciaService.criar(
                    placaVeiculo,
                    mov.getResponsavel(),
                    instaladorNome,
                    "EM_ANDAMENTO",
                    "EQUIPAMENTO_NAO_DEVOLVIDO",
                    descricao,
                    mov.getRastreador() != null ? mov.getRastreador().getId() : null,
                    mov.getId()
            );
        } catch (Exception ignored) {
        }
    }

    private void criarOcorrenciaRastreadorNaoDevolvido(Movimentacao mov, Rastreador rastreador) {
        try {
            String descricao = "Rastreador não devolvido na retirada: " + rastreador.getId()
                    + ". Cliente: " + mov.getCliente()
                    + ". Placa: " + (mov.getPlaca() != null ? mov.getPlaca() : "N/A");

            String instaladorNome = mov.getInstalador() != null ? mov.getInstalador().getNomeCompleto() : null;
            String placaVeiculo = mov.getPlaca() != null ? mov.getPlaca() : "SEM_PLACA";

            ocorrenciaService.criar(
                    placaVeiculo,
                    mov.getResponsavel(),
                    instaladorNome,
                    "EM_ANDAMENTO",
                    "EQUIPAMENTO_NAO_DEVOLVIDO",
                    descricao,
                    rastreador.getId(),
                    mov.getId()
            );
        } catch (Exception ignored) {
        }
    }
}
