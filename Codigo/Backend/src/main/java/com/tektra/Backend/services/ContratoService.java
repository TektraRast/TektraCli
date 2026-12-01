package com.tektra.Backend.services;

import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.movimentacao.TipoContrato;
import com.tektra.Backend.domain.movimentacao.TipoOperacao;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class ContratoService {
    private static final ZoneId TIME_ZONE_SP = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter DATA_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final MovimentacaoRepository movimentacaoRepository;
    private final RastreadorRepository rastreadorRepository;
    private volatile Instant ultimaVarredura = Instant.EPOCH;
    private static final Duration INTERVALO_VARREDURA = Duration.ofMinutes(10);

    public ContratoService(
            MovimentacaoRepository movimentacaoRepository,
            RastreadorRepository rastreadorRepository
    ) {
        this.movimentacaoRepository = movimentacaoRepository;
        this.rastreadorRepository = rastreadorRepository;
    }

    @Transactional
    public void processarVencimentosSobDemanda() {
        Instant agora = Instant.now();
        if (Duration.between(ultimaVarredura, agora).compareTo(INTERVALO_VARREDURA) < 0) {
            return;
        }
        synchronized (this) {
            agora = Instant.now();
            if (Duration.between(ultimaVarredura, agora).compareTo(INTERVALO_VARREDURA) < 0) {
                return;
            }
            ultimaVarredura = agora;
        }
        processarVencimentosContratos();
    }

    @Transactional
    public void processarVencimentosContratos() {
        List<Rastreador> candidatos = rastreadorRepository.findByStatusIn(
                List.of(StatusRastreador.EM_USO, StatusRastreador.CONTRATO_VENCIDO)
        );
        for (Rastreador rastreador : candidatos) {
            processarContratoRastreador(rastreador.getId());
        }
    }

    @Transactional
    public void processarContratoRastreador(String rastreadorId) {
        Optional<Movimentacao> contratoOpt = buscarMovimentacaoContratoAtivo(rastreadorId);
        if (contratoOpt.isEmpty()) {
            return;
        }

        Movimentacao contrato = contratoOpt.get();
        if (contrato.getTipoOperacao() != TipoOperacao.COMODATO || contrato.getDataFimContrato() == null) {
            return;
        }

        LocalDate hoje = LocalDate.now(TIME_ZONE_SP);
        if (!contrato.getDataFimContrato().isBefore(hoje)) {
            restaurarEmUsoSeContratoVencido(rastreadorId);
            return;
        }

        if (isContratoPadraoUmAno(contrato)) {
            renovarAutomaticamente(contrato);
            return;
        }

        Rastreador rastreador = rastreadorRepository.findById(rastreadorId).orElse(null);
        if (rastreador == null) {
            return;
        }

        if (rastreador.getStatus() == StatusRastreador.EM_USO
                || rastreador.getStatus() == StatusRastreador.CONTRATO_VENCIDO) {
            if (rastreador.getStatus() != StatusRastreador.CONTRATO_VENCIDO) {
                rastreador.setStatus(StatusRastreador.CONTRATO_VENCIDO);
                rastreadorRepository.save(rastreador);
            }
        }
    }

    @Transactional
    public Map<String, Object> renovarContrato(String rastreadorId, int duracaoMeses) {
        if (duracaoMeses < 1 || duracaoMeses > 120) {
            throw new IllegalArgumentException("Informe uma duração entre 1 e 120 meses.");
        }

        Rastreador rastreador = rastreadorRepository.findById(rastreadorId)
                .orElseThrow(() -> new IllegalArgumentException("Rastreador não encontrado."));

        if (rastreador.getStatus() != StatusRastreador.EM_USO
                && rastreador.getStatus() != StatusRastreador.CONTRATO_VENCIDO) {
            throw new IllegalArgumentException(
                    "Apenas rastreadores instalados ou com contrato vencido podem renovar o contrato.");
        }

        Movimentacao contrato = buscarMovimentacaoContratoAtivo(rastreadorId)
                .orElseThrow(() -> new IllegalArgumentException("Não há contrato ativo de comodato para renovar."));

        if (contrato.getTipoOperacao() != TipoOperacao.COMODATO) {
            throw new IllegalArgumentException("Apenas contratos de comodato podem ser renovados.");
        }

        LocalDate hoje = LocalDate.now(TIME_ZONE_SP);
        LocalDate novoFim = hoje.plusMonths(duracaoMeses);

        contrato.setDataInicioContrato(hoje);
        contrato.setDataFimContrato(novoFim);
        contrato.setDuracaoMeses(duracaoMeses);
        contrato.setTipoContrato(duracaoMeses == 12 ? TipoContrato.PADRAO : TipoContrato.CUSTOMIZADO);
        movimentacaoRepository.save(contrato);

        rastreador.setStatus(StatusRastreador.EM_USO);
        rastreadorRepository.save(rastreador);

        return Map.of(
                "mensagem", "Contrato renovado com sucesso.",
                "status", StatusRastreador.EM_USO.name(),
                "dataFimContrato", novoFim.format(DATA_FORMATTER),
                "duracaoMeses", duracaoMeses
        );
    }

    public Optional<Movimentacao> buscarMovimentacaoContratoAtivo(String rastreadorId) {
        List<Movimentacao> historico = movimentacaoRepository.findByRastreadorIdOrderByDataOperacaoDesc(rastreadorId);
        if (historico.isEmpty()) {
            return Optional.empty();
        }

        Movimentacao ultima = historico.get(0);
        if (ultima.getEvento() == Evento.RETIRADA) {
            return Optional.empty();
        }

        return historico.stream()
                .filter(this::movimentacaoPossuiContrato)
                .findFirst();
    }

    private void renovarAutomaticamente(Movimentacao contrato) {
        LocalDate hoje = LocalDate.now(TIME_ZONE_SP);
        LocalDate novoFim = contrato.getDataFimContrato();
        while (novoFim != null && novoFim.isBefore(hoje)) {
            novoFim = novoFim.plusMonths(12);
        }

        if (novoFim != null && !novoFim.equals(contrato.getDataFimContrato())) {
            contrato.setDataFimContrato(novoFim);
            contrato.setDuracaoMeses(12);
            contrato.setTipoContrato(TipoContrato.PADRAO);
            movimentacaoRepository.save(contrato);
        }

        restaurarEmUsoSeContratoVencido(contrato.getRastreador().getId());
    }

    private void restaurarEmUsoSeContratoVencido(String rastreadorId) {
        rastreadorRepository.findById(rastreadorId).ifPresent(rastreador -> {
            if (rastreador.getStatus() == StatusRastreador.CONTRATO_VENCIDO) {
                rastreador.setStatus(StatusRastreador.EM_USO);
                rastreadorRepository.save(rastreador);
            }
        });
    }

    private boolean movimentacaoPossuiContrato(Movimentacao movimentacao) {
        if (movimentacao.getEvento() != Evento.INSTALACAO && movimentacao.getEvento() != Evento.TRANSFERENCIA) {
            return false;
        }
        return movimentacao.getTipoOperacao() == TipoOperacao.COMODATO
                && movimentacao.getDataFimContrato() != null;
    }

    private boolean isContratoPadraoUmAno(Movimentacao movimentacao) {
        if (movimentacao.getTipoContrato() == TipoContrato.PADRAO) {
            return true;
        }
        Integer duracao = movimentacao.getDuracaoMeses();
        return duracao != null && duracao == 12 && movimentacao.getTipoContrato() != TipoContrato.CUSTOMIZADO;
    }
}
