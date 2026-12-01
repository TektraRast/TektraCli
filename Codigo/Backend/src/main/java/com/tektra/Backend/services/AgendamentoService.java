package com.tektra.Backend.services;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.agendamento.Agendamento;
import com.tektra.Backend.domain.agendamento.StatusAgendamento;
import com.tektra.Backend.domain.agendamento.TipoAgendamento;
import com.tektra.Backend.domain.agendamento.dto.AgendamentoRequest;
import com.tektra.Backend.domain.agendamento.dto.AgendamentoResponse;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.domain.equipamento.kit.KitItem;
import com.tektra.Backend.domain.instalador.Instalador;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.repositories.AgendamentoRepository;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.InstaladorRepository;
import com.tektra.Backend.repositories.KitItemRepository;
import com.tektra.Backend.repositories.KitRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@Service
public class AgendamentoService {

    private final AgendamentoRepository agendamentoRepository;
    private final RastreadorRepository rastreadorRepository;
    private final AcessorioRepository acessorioRepository;
    private final InstaladorRepository instaladorRepository;
    private final KitRepository kitRepository;
    private final KitItemRepository kitItemRepository;
    private final AlertaService alertaService;

    public AgendamentoService(
            AgendamentoRepository agendamentoRepository,
            RastreadorRepository rastreadorRepository,
            AcessorioRepository acessorioRepository,
            InstaladorRepository instaladorRepository,
            KitRepository kitRepository,
            KitItemRepository kitItemRepository,
            AlertaService alertaService
    ) {
        this.agendamentoRepository = agendamentoRepository;
        this.rastreadorRepository = rastreadorRepository;
        this.acessorioRepository = acessorioRepository;
        this.instaladorRepository = instaladorRepository;
        this.kitRepository = kitRepository;
        this.kitItemRepository = kitItemRepository;
        this.alertaService = alertaService;
    }

    @Transactional(readOnly = true)
    public List<AgendamentoResponse> listar(
            LocalDate dataInicio,
            LocalDate dataFim,
            String rastreadorId,
            UUID instaladorId,
            String tipoAgendamento,
            String status
    ) {
        List<Agendamento> lista;
        if (dataInicio != null && dataFim != null) {
            lista = agendamentoRepository.findByDataAgendamentoBetweenOrderByDataAgendamentoAscHorarioInicioAsc(
                    dataInicio,
                    dataFim
            );
        } else if (rastreadorId != null && !rastreadorId.isBlank()) {
            lista = agendamentoRepository.findByRastreadorIdOrderByDataAgendamentoAscHorarioInicioAsc(rastreadorId);
        } else if (instaladorId != null) {
            lista = agendamentoRepository.findByInstaladorIdOrderByDataAgendamentoAscHorarioInicioAsc(instaladorId);
        } else if (tipoAgendamento != null && !tipoAgendamento.isBlank()) {
            lista = agendamentoRepository.findByTipoAgendamentoOrderByDataAgendamentoAscHorarioInicioAsc(
                    parseTipoAgendamento(tipoAgendamento)
            );
        } else if (status != null && !status.isBlank()) {
            lista = agendamentoRepository.findByStatusOrderByDataAgendamentoAscHorarioInicioAsc(parseStatus(status));
        } else {
            lista = agendamentoRepository.findAllEnrichedOrderByUpdatedAtDesc();
        }

        TipoAgendamento tipoFiltro = tipoAgendamento != null && !tipoAgendamento.isBlank()
                ? parseTipoAgendamento(tipoAgendamento)
                : null;
        StatusAgendamento statusFiltro = status != null && !status.isBlank()
                ? parseStatus(status)
                : null;

        return lista.stream()
                .filter((agendamento) -> rastreadorId == null || rastreadorId.isBlank()
                        || (agendamento.getRastreador() != null && agendamento.getRastreador().getId().equals(rastreadorId)))
                .filter((agendamento) -> instaladorId == null
                        || agendamento.getInstalador().getId().equals(instaladorId))
                .filter((agendamento) -> tipoFiltro == null || agendamento.getTipoAgendamento() == tipoFiltro)
                .filter((agendamento) -> statusFiltro == null || agendamento.getStatus() == statusFiltro)
                .map(AgendamentoResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public AgendamentoResponse buscarPorId(Long id) {
        return AgendamentoResponse.from(buscarAgendamento(id));
    }

    @Transactional
    public AgendamentoResponse criar(AgendamentoRequest request) {
        Agendamento agendamento = new Agendamento();
        agendamento.setUser(obterUsuarioLogado());
        aplicarDados(agendamento, request);
        Agendamento salvo = agendamentoRepository.save(agendamento);
        atualizarStatusRastreadorPosAgendamento(salvo, null);
        alertaService.criarAlertaAgendamentoCriado(salvo);
        alertaService.gerarAlertasAutomaticos(false);
        return AgendamentoResponse.from(salvo);
    }

    @Transactional
    public AgendamentoResponse atualizar(Long id, AgendamentoRequest request) {
        Agendamento agendamento = buscarAgendamento(id);
        aplicarDados(agendamento, request);
        Agendamento salvo = agendamentoRepository.save(agendamento);
        alertaService.gerarAlertasAutomaticos(false);
        return AgendamentoResponse.from(salvo);
    }

    @Transactional
    public AgendamentoResponse atualizarStatus(Long id, String status) {
        Agendamento agendamento = buscarAgendamento(id);
        StatusAgendamento statusAnterior = agendamento.getStatus();
        StatusAgendamento novoStatus = parseStatus(status);
        agendamento.setStatus(novoStatus);
        Agendamento salvo = agendamentoRepository.save(agendamento);
        atualizarStatusRastreadorPosAgendamento(salvo, statusAnterior);
        alertaService.gerarAlertasAutomaticos(false);
        return AgendamentoResponse.from(salvo);
    }

    @Transactional
    public void excluir(Long id) {
        if (!agendamentoRepository.existsById(id)) {
            throw new IllegalArgumentException("Agendamento não encontrado.");
        }
        agendamentoRepository.deleteById(id);
        alertaService.gerarAlertasAutomaticos(false);
    }

    private void aplicarDados(Agendamento agendamento, AgendamentoRequest request) {
        boolean temRastreador = request.rastreadorId() != null && !request.rastreadorId().isBlank();
        boolean temAcessorio = request.acessorioId() != null;
        boolean temKit = request.kitId() != null;

        if (temKit) {
            if (temAcessorio) {
                throw new IllegalArgumentException("Para kits, informe acessorioIds em vez de acessorioId.");
            }
        } else if (temRastreador == temAcessorio) {
            throw new IllegalArgumentException("Informe rastreadorId ou acessorioId, mas apenas um deles.");
        }

        UUID instaladorUuid = parseUuid(request.instaladorId(), "instaladorId inválido.");
        Instalador instalador = instaladorRepository.findById(instaladorUuid)
                .orElseThrow(() -> new IllegalArgumentException("Instalador não encontrado: " + request.instaladorId()));

        LocalDate dataAgendamento = parseData(request.dataAgendamento());
        LocalTime horarioInicio = parseHorario(request.horarioInicio(), "horarioInicio inválido. Use HH:mm.");

        if (temKit) {
            Kit kit = kitRepository.findById(request.kitId())
                    .orElseThrow(() -> new IllegalArgumentException("Kit não encontrado: " + request.kitId()));
            List<KitItem> itensKit = kitItemRepository.findByKitIdOrderByIdAsc(kit.getId());
            boolean kitExigeRastreador = itensKit.stream().anyMatch((item) -> "RASTREADOR".equals(item.getTipoItem().name()));
            boolean kitExigeAcessorio = itensKit.stream().anyMatch((item) -> "ACESSORIO".equals(item.getTipoItem().name()));

            if (kitExigeRastreador && !temRastreador) {
                throw new IllegalArgumentException("Selecione um rastreador para este kit.");
            }
            if (kitExigeAcessorio && (request.acessorioIds() == null || request.acessorioIds().isEmpty())) {
                throw new IllegalArgumentException("Selecione ao menos um acessório para este kit.");
            }

            agendamento.setKit(kit);
            agendamento.setAcessorio(null);
            if (temRastreador) {
                Rastreador rastreador = rastreadorRepository.findById(request.rastreadorId())
                        .orElseThrow(() -> new IllegalArgumentException("Rastreador não encontrado: " + request.rastreadorId()));
                agendamento.setRastreador(rastreador);
            } else {
                agendamento.setRastreador(null);
            }

            List<Acessorio> acessoriosKit = new ArrayList<>();
            if (request.acessorioIds() != null) {
                for (Long acessorioId : new LinkedHashSet<>(request.acessorioIds())) {
                    acessoriosKit.add(acessorioRepository.findById(acessorioId)
                            .orElseThrow(() -> new IllegalArgumentException("Acessório não encontrado: " + acessorioId)));
                }
            }
            definirAcessoriosKit(agendamento, acessoriosKit);
        } else if (temRastreador) {
            Rastreador rastreador = rastreadorRepository.findById(request.rastreadorId())
                    .orElseThrow(() -> new IllegalArgumentException("Rastreador não encontrado: " + request.rastreadorId()));
            agendamento.setRastreador(rastreador);
            agendamento.setAcessorio(null);
            agendamento.setKit(null);
            definirAcessoriosKit(agendamento, List.of());
        } else if (temAcessorio) {
            Acessorio acessorio = acessorioRepository.findById(request.acessorioId())
                    .orElseThrow(() -> new IllegalArgumentException("Acessório não encontrado: " + request.acessorioId()));
            agendamento.setAcessorio(acessorio);
            agendamento.setRastreador(null);
            agendamento.setKit(null);
            definirAcessoriosKit(agendamento, List.of());
        }

        agendamento.setInstalador(instalador);
        agendamento.setCliente(request.cliente().trim());
        agendamento.setTipoAgendamento(parseTipoAgendamento(request.tipoAgendamento()));
        agendamento.setDataAgendamento(dataAgendamento);
        agendamento.setHorarioInicio(horarioInicio);
        agendamento.setObservacoes(request.observacoes());

        if (request.status() != null && !request.status().isBlank()) {
            agendamento.setStatus(parseStatus(request.status()));
        } else if (agendamento.getStatus() == null) {
            agendamento.setStatus(StatusAgendamento.AGENDADO);
        }
    }

    private void atualizarStatusRastreadorPosAgendamento(Agendamento agendamento, StatusAgendamento statusAnterior) {
        if (agendamento.getTipoAgendamento() != TipoAgendamento.RETIRADA) return;
        if (agendamento.getRastreador() == null) return;

        Rastreador rastreador = agendamento.getRastreador();
        StatusAgendamento statusAtual = agendamento.getStatus();

        if (statusAtual == StatusAgendamento.AGENDADO) {
            rastreador.setStatus(StatusRastreador.RETIRADA_AGENDADA);
            rastreadorRepository.save(rastreador);
        } else if (statusAtual == StatusAgendamento.CANCELADO) {
            if (rastreador.getStatus() == StatusRastreador.RETIRADA_AGENDADA) {
                rastreador.setStatus(StatusRastreador.AGUARDANDO_RETIRADA);
                rastreadorRepository.save(rastreador);
            }
        }
    }

    private void definirAcessoriosKit(Agendamento agendamento, List<Acessorio> acessorios) {
        agendamento.getAcessoriosKit().clear();
        agendamento.getAcessoriosKit().addAll(acessorios);
    }

    private Agendamento buscarAgendamento(Long id) {
        return agendamentoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Agendamento não encontrado."));
    }

    private TipoAgendamento parseTipoAgendamento(String value) {
        try {
            return TipoAgendamento.valueOf(value.trim().toUpperCase());
        } catch (Exception e) {
            throw new IllegalArgumentException("tipoAgendamento inválido. Use INSTALACAO, RETIRADA ou MANUTENCAO.");
        }
    }

    private StatusAgendamento parseStatus(String value) {
        try {
            return StatusAgendamento.valueOf(value.trim().toUpperCase());
        } catch (Exception e) {
            throw new IllegalArgumentException("status inválido. Use AGENDADO, CONCLUIDO ou CANCELADO.");
        }
    }

    private LocalDate parseData(String value) {
        try {
            return LocalDate.parse(value.trim());
        } catch (Exception e) {
            throw new IllegalArgumentException("dataAgendamento inválida. Use yyyy-MM-dd.");
        }
    }

    private LocalTime parseHorario(String value, String message) {
        try {
            return LocalTime.parse(value.trim());
        } catch (Exception e) {
            throw new IllegalArgumentException(message);
        }
    }

    private UUID parseUuid(String value, String message) {
        try {
            return UUID.fromString(value.trim());
        } catch (Exception e) {
            throw new IllegalArgumentException(message);
        }
    }

    private User obterUsuarioLogado() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            return user;
        }
        throw new IllegalArgumentException("Usuário autenticado não encontrado.");
    }
}
