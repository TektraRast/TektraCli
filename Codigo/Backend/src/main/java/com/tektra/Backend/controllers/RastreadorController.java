package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.acessorio.dto.AcessorioDetalheResponse;
import com.tektra.Backend.domain.agendamento.StatusAgendamento;
import com.tektra.Backend.domain.agendamento.TipoAgendamento;
import com.tektra.Backend.domain.agendamento.dto.AgendamentoResponse;
import com.tektra.Backend.domain.movimentacao.EstadoEquipamentoRetirada;
import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.domain.rastreador.dto.RenovarContratoRequest;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.services.ContratoService;
import jakarta.validation.Valid;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.AgendamentoRepository;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/rastreadores")
public class RastreadorController {

    private final RastreadorRepository rastreadorRepository;
    private final AcessorioRepository acessorioRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final ContratoService contratoService;

    public RastreadorController(
            RastreadorRepository rastreadorRepository,
            AcessorioRepository acessorioRepository,
            MovimentacaoRepository movimentacaoRepository,
            AgendamentoRepository agendamentoRepository,
            ContratoService contratoService
    ) {
        this.rastreadorRepository = rastreadorRepository;
        this.acessorioRepository = acessorioRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.contratoService = contratoService;
    }

    @GetMapping
    public Page<Rastreador> listar(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String buscaId,
            @RequestParam(required = false) String marca,
            @RequestParam(required = false) String modelo,
            @RequestParam(required = false) String configurado,
            @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        contratoService.processarVencimentosSobDemanda();

        StatusRastreador statusEnum = null;
        if (status != null && !status.isBlank()) {
            try {
                statusEnum = StatusRastreador.valueOf(status.trim().toUpperCase());
            } catch (IllegalArgumentException ignored) {
            }
        }

        return rastreadorRepository.search(
                statusEnum,
                blankToEmpty(buscaId),
                blankToEmpty(marca),
                blankToEmpty(modelo),
                blankToEmpty(configurado),
                pageable
        );
    }

    private static String blankToEmpty(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        return value.trim();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Rastreador> buscarPorId(@PathVariable String id) {
        contratoService.processarContratoRastreador(id);
        return rastreadorRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/acessorios")
    public ResponseEntity<List<AcessorioDetalheResponse>> listarAcessorios(@PathVariable String id) {
        if (!rastreadorRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        List<AcessorioDetalheResponse> acessorios = acessorioRepository.findByRastreadorVinculadoOrderByUpdatedAtDesc(id)
                .stream()
                .map(AcessorioDetalheResponse::from)
                .toList();
        return ResponseEntity.ok(acessorios);
    }

    @PostMapping
    public ResponseEntity<?> criar(@RequestBody Rastreador rastreador) {
        if (isFuncionario(obterUsuarioLogado())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("mensagem", "Funcionários não podem cadastrar rastreadores."));
        }
        if (rastreador.getId() == null || rastreador.getId().isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        if (rastreadorRepository.existsById(rastreador.getId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }
        
        String nomeUsuario = com.tektra.Backend.infra.security.AuditoriaSessao.loginOuSistema();
        rastreador.setCreatedBy(nomeUsuario);
        rastreador.setUpdatedBy(nomeUsuario);
        if (rastreador.getStatus() == null) {
            rastreador.setStatus(StatusRastreador.DISPONIVEL);
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(rastreadorRepository.save(rastreador));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Rastreador> atualizar(@PathVariable String id, @RequestBody Rastreador dados) {
        User usuarioLogado = obterUsuarioLogado();
        return rastreadorRepository.findById(id)
                .map(existing -> {
                    if (isFuncionario(usuarioLogado)) {
                        existing.setConfigurado(dados.getConfigurado());
                    } else {
                        existing.setMarca(dados.getMarca());
                        existing.setModelo(dados.getModelo());
                        existing.setDataEntrada(dados.getDataEntrada());
                        existing.setConfigurado(dados.getConfigurado());
                        existing.setObservacao(dados.getObservacao());
                    }

                    existing.setUpdatedBy(com.tektra.Backend.infra.security.AuditoriaSessao.loginOuSistema());

                    return ResponseEntity.ok(rastreadorRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> excluir(@PathVariable String id) {
        if (isFuncionario(obterUsuarioLogado())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("mensagem", "Funcionários não podem excluir rastreadores."));
        }
        if (!rastreadorRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        rastreadorRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/encerrar-contrato")
    @Transactional
    public ResponseEntity<?> encerrarContrato(@PathVariable String id) {
        Optional<Rastreador> rastreadorOpt = rastreadorRepository.findById(id);
        if (rastreadorOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Rastreador rastreador = rastreadorOpt.get();

        if (rastreador.getStatus() == StatusRastreador.EM_MANUTENCAO) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Não é possível encerrar contrato enquanto o rastreador está em manutenção."));
        }

        if (rastreador.getStatus() == StatusRastreador.AGUARDANDO_RETIRADA
                || rastreador.getStatus() == StatusRastreador.RETIRADA_AGENDADA) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Contrato já encerrado para este rastreador."));
        }

        if (rastreador.getStatus() != StatusRastreador.EM_USO
                && rastreador.getStatus() != StatusRastreador.CONTRATO_VENCIDO) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Apenas rastreadores instalados podem encerrar contrato."));
        }

        List<Movimentacao> historico = movimentacaoRepository.findByRastreadorIdOrderByDataOperacaoDesc(id);
        if (historico.isEmpty()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Não há movimentações para encerrar contrato."));
        }

        Movimentacao ultimaMovimentacao = historico.get(0);
        if (ultimaMovimentacao.getEvento() == Evento.RETIRADA) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Contrato já encerrado para este rastreador."));
        }

        boolean teveInstalacao = historico.stream()
                .anyMatch(m -> m.getEvento() == Evento.INSTALACAO || m.getEvento() == Evento.TRANSFERENCIA);
        if (!teveInstalacao) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Não existe instalação prévia para encerrar o contrato."));
        }

        rastreador.setStatus(StatusRastreador.AGUARDANDO_RETIRADA);
        rastreadorRepository.save(rastreador);

        return ResponseEntity.ok(Map.of(
                "mensagem", "Contrato encerrado. Rastreador aguardando retirada em campo.",
                "status", StatusRastreador.AGUARDANDO_RETIRADA.name()
        ));
    }

    @PostMapping("/{id}/renovar-contrato")
    @Transactional
    public ResponseEntity<?> renovarContrato(
            @PathVariable String id,
            @Valid @RequestBody RenovarContratoRequest request
    ) {
        if (!rastreadorRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }

        try {
            return ResponseEntity.ok(contratoService.renovarContrato(id, request.duracaoMeses()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", ex.getMessage()));
        }
    }

    @PostMapping("/{id}/finalizar-manutencao")
    @Transactional
    public ResponseEntity<?> finalizarManutencao(@PathVariable String id) {
        Optional<Rastreador> rastreadorOpt = rastreadorRepository.findById(id);
        if (rastreadorOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        List<Movimentacao> historico = movimentacaoRepository.findByRastreadorIdOrderByDataOperacaoDesc(id);
        if (historico.isEmpty() || historico.get(0).getEvento() != Evento.MANUTENCAO) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Este rastreador não está em manutenção."));
        }

        Rastreador rastreador = rastreadorOpt.get();
        if (rastreador.getStatus() != StatusRastreador.EM_MANUTENCAO) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Este rastreador não está em manutenção ativa."));
        }

        Optional<Movimentacao> movimentacaoAnteriorOpt = historico.stream()
                .skip(1)
                .filter(m -> m.getEvento() != Evento.MANUTENCAO)
                .findFirst();

        if (movimentacaoAnteriorOpt.isPresent()) {
            aplicarStatusRastreadorPorMovimentacao(rastreador, movimentacaoAnteriorOpt.get());
        } else {
            rastreador.setStatus(StatusRastreador.DISPONIVEL);
        }
        rastreadorRepository.save(rastreador);
        contratoService.processarContratoRastreador(id);

        return ResponseEntity.ok(Map.of(
                "mensagem", "Manutenção finalizada. Status anterior restaurado.",
                "status", rastreadorRepository.findById(id)
                        .map(r -> r.getStatus().name())
                        .orElse(rastreador.getStatus().name())
        ));
    }

    @PostMapping("/{id}/marcar-consertado")
    @Transactional
    public ResponseEntity<?> marcarConsertado(@PathVariable String id) {
        Optional<Rastreador> rastreadorOpt = rastreadorRepository.findById(id);
        if (rastreadorOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Rastreador rastreador = rastreadorOpt.get();
        if (rastreador.getStatus() != StatusRastreador.DANIFICADO) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", "Apenas rastreadores com status danificado podem ser marcados como consertados."));
        }

        rastreador.setStatus(StatusRastreador.DISPONIVEL);
        rastreadorRepository.save(rastreador);

        return ResponseEntity.ok(Map.of(
                "mensagem", "Rastreador consertado. Equipamento disponível em estoque.",
                "status", StatusRastreador.DISPONIVEL.name()
        ));
    }

    @GetMapping("/{id}/agendamento-retirada")
    public ResponseEntity<?> buscarAgendamentoRetiradaAtivo(@PathVariable String id) {
        if (!rastreadorRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        return agendamentoRepository
                .findFirstByRastreadorIdAndTipoAgendamentoAndStatusOrderByDataAgendamentoAscHorarioInicioAsc(
                        id, TipoAgendamento.RETIRADA, StatusAgendamento.AGENDADO)
                .map(a -> ResponseEntity.ok(AgendamentoResponse.from(a)))
                .orElse(ResponseEntity.notFound().build());
    }

    private User obterUsuarioLogado() {
        try {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.getPrincipal() instanceof User user) {
                return user;
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private boolean isFuncionario(User user) {
        return user != null && user.getRole() == UserRole.USER;
    }

    private String obterNomeUsuarioLogado() {
        User user = obterUsuarioLogado();
        return user != null ? user.getName() : "Sistema";
    }

    private void aplicarStatusRastreadorPorMovimentacao(Rastreador rastreador, Movimentacao movimentacao) {
        if (movimentacao.getEvento() == Evento.RETIRADA) {
            if (Boolean.FALSE.equals(movimentacao.getEquipamentoRecuperado())) {
                EstadoEquipamentoRetirada estadoNaoRecuperado = EstadoEquipamentoRetirada.from(movimentacao.getEstadoEquipamento());
                if (estadoNaoRecuperado == EstadoEquipamentoRetirada.DANIFICADO) {
                    rastreador.setStatus(StatusRastreador.DANIFICADO);
                } else {
                    rastreador.setStatus(StatusRastreador.NAO_RECUPERADO);
                }
            } else if (Boolean.TRUE.equals(movimentacao.getEquipamentoRecuperado())) {
                EstadoEquipamentoRetirada estado = EstadoEquipamentoRetirada.from(movimentacao.getEstadoEquipamento());
                if (estado == null) {
                    rastreador.setStatus(StatusRastreador.DISPONIVEL);
                } else {
                    rastreador.setStatus(switch (estado) {
                        case BOM_ESTADO -> StatusRastreador.DISPONIVEL;
                        case PRECISA_MANUTENCAO -> StatusRastreador.PRECISA_MANUTENCAO;
                        case DANIFICADO -> StatusRastreador.DANIFICADO;
                    });
                }
            } else {
                rastreador.setStatus(StatusRastreador.DISPONIVEL);
            }
            return;
        }

        if (movimentacao.getEvento() == Evento.INSTALACAO
                || movimentacao.getEvento() == Evento.TRANSFERENCIA) {
            rastreador.setStatus(StatusRastreador.EM_USO);
            return;
        }

        rastreador.setStatus(StatusRastreador.DISPONIVEL);
    }
}