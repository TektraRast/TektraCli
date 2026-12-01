package com.tektra.Backend.services;

import com.tektra.Backend.domain.agendamento.Agendamento;
import com.tektra.Backend.domain.agendamento.StatusAgendamento;
import com.tektra.Backend.domain.agendamento.TipoAgendamento;
import com.tektra.Backend.domain.alerta.Alerta;
import com.tektra.Backend.domain.alerta.AlertaRepository;
import com.tektra.Backend.domain.alerta.dto.AlertaResponseDTO;
import com.tektra.Backend.domain.correios.PacoteRastreio;
import com.tektra.Backend.domain.correios.dto.RastreioCorreiosResponse;
import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.repositories.AgendamentoRepository;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import com.tektra.Backend.domain.ocorrencia.Ocorrencia;
import com.tektra.Backend.domain.ocorrencia.Status;
import com.tektra.Backend.repositories.OcorrenciaRepository;
import com.tektra.Backend.repositories.PacoteRastreioRepository;
import com.tektra.Backend.repositories.StatusRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.time.format.DateTimeFormatter;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Service
public class AlertaService {

    private static final Logger log = LoggerFactory.getLogger(AlertaService.class);
    private static final String STATUS_NOVO = "Novo";
    private static final int MESES_MANUTENCAO_PREVENTIVA = 6;
    private static final int LIMITE_PACOTES_POR_SINCRONIZACAO = 8;
    private static final String TITULO_MANUTENCAO_PREVENTIVA = "Manutenção preventiva recomendada";
    private static final DateTimeFormatter DATA_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter HORA_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    private static final Duration INTERVALO_SINCRONIZACAO_PACOTES = Duration.ofMinutes(3);

    private volatile Instant ultimaSincronizacaoPacotes = Instant.EPOCH;

    private final AlertaRepository alertaRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final RastreadorRepository rastreadorRepository;
    private final ContratoService contratoService;
    private final OcorrenciaRepository ocorrenciaRepository;
    private final StatusRepository statusOcorrenciaRepository;
    private final PacoteRastreioRepository pacoteRastreioRepository;
    private final SeuRastreioService seuRastreioService;

    public AlertaService(
            AlertaRepository alertaRepository,
            AgendamentoRepository agendamentoRepository,
            MovimentacaoRepository movimentacaoRepository,
            RastreadorRepository rastreadorRepository,
            ContratoService contratoService,
            OcorrenciaRepository ocorrenciaRepository,
            StatusRepository statusOcorrenciaRepository,
            PacoteRastreioRepository pacoteRastreioRepository,
            SeuRastreioService seuRastreioService
    ) {
        this.alertaRepository = alertaRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.rastreadorRepository = rastreadorRepository;
        this.contratoService = contratoService;
        this.ocorrenciaRepository = ocorrenciaRepository;
        this.statusOcorrenciaRepository = statusOcorrenciaRepository;
        this.pacoteRastreioRepository = pacoteRastreioRepository;
        this.seuRastreioService = seuRastreioService;
    }

    @Transactional
    public List<AlertaResponseDTO> listarAlertas() {
        return listarAlertas(false);
    }

    @Transactional
    public List<AlertaResponseDTO> listarAlertas(boolean sincronizarPacotes) {
        if (sincronizarPacotes) {
            atualizarOperacionalAgora();
            sincronizarPacotesSePermitido();
        } else {
            atualizarOperacionalSobDemanda();
        }

        return alertaRepository.findAllByOrderByDataDescIdDesc()
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Transactional
    public void gerarAlertasAutomaticos(boolean sincronizarPacotes) {
        executarGeracaoSegura(this::gerarAlertasCriticosAgendamentosAtrasados);
        executarGeracaoSegura(this::gerarAlertasContratosProximosDoFim);
        executarGeracaoSegura(this::gerarAlertasContratosVencidos);
        executarGeracaoSegura(this::gerarAlertasOcorrenciasUrgentes);
        executarGeracaoSegura(this::gerarAlertasStatusEquipamentos);
        executarGeracaoSegura(this::gerarAlertasManutencaoPreventiva);
        if (sincronizarPacotes) {
            executarGeracaoSegura(this::gerarAlertasPacotes);
        }
    }

    private volatile Instant ultimaVarreduraOperacional = Instant.EPOCH;
    private static final Duration INTERVALO_VARREDURA_SOB_DEMANDA = Duration.ofMinutes(10);

    private void atualizarOperacionalSobDemanda() {
        Instant agora = Instant.now();
        if (Duration.between(ultimaVarreduraOperacional, agora).compareTo(INTERVALO_VARREDURA_SOB_DEMANDA) < 0) {
            return;
        }
        synchronized (this) {
            agora = Instant.now();
            if (Duration.between(ultimaVarreduraOperacional, agora).compareTo(INTERVALO_VARREDURA_SOB_DEMANDA) < 0) {
                return;
            }
            ultimaVarreduraOperacional = agora;
        }
        executarVarreduraOperacional();
    }

    private void atualizarOperacionalAgora() {
        synchronized (this) {
            ultimaVarreduraOperacional = Instant.now();
        }
        executarVarreduraOperacional();
    }

    private void executarVarreduraOperacional() {
        executarGeracaoSegura(contratoService::processarVencimentosContratos);
        gerarAlertasAutomaticos(false);
    }

    private void sincronizarPacotesSePermitido() {
        Instant agora = Instant.now();
        if (Duration.between(ultimaSincronizacaoPacotes, agora).compareTo(INTERVALO_SINCRONIZACAO_PACOTES) < 0) {
            return;
        }
        synchronized (this) {
            if (Duration.between(ultimaSincronizacaoPacotes, agora).compareTo(INTERVALO_SINCRONIZACAO_PACOTES) < 0) {
                return;
            }
            ultimaSincronizacaoPacotes = agora;
            executarGeracaoSegura(this::gerarAlertasPacotes);
        }
    }

    private void executarGeracaoSegura(Runnable geracao) {
        try {
            geracao.run();
        } catch (Exception ex) {
            log.warn("Falha ao gerar alertas automaticamente: {}", ex.getMessage());
        }
    }

    @Transactional
    public void criarAlertaAgendamentoCriado(Agendamento agendamento) {
        TipoAgendamento tipo = agendamento.getTipoAgendamento();
        if (tipo == null) return;

        criarAlertaSeNaoExistir(
                prioridadeAgendamento(tipo),
                tipoLabel(tipo) + " agendada",
                "Agendamento #" + agendamento.getId() + " para " + formatarDataHoraAgendamento(agendamento) + ".",
                rastreadorLabel(agendamento),
                equipamentoLabel(agendamento),
                agendamento.getCliente(),
                tipoLabel(tipo),
                STATUS_NOVO
        );
    }

    @Transactional
    public void criarAlertaStatusPacote(PacoteRastreio pacote, RastreioCorreiosResponse rastreio) {
        if (pacote == null || rastreio == null) return;

        String statusPacote = textoOuVazio(rastreio.status());
        String prioridade = prioridadePacote(statusPacote, rastreio);
        if (prioridade == null) return;

        String titulo = "Entregue".equalsIgnoreCase(statusPacote)
                ? "Pacote entregue"
                : "Pacote com problema na entrega";
        String subtitulo = "Pacote " + pacote.getCodigo()
                + " para " + textoOuPadrao(pacote.getDestinatario(), "destinatário não informado")
                + " está com status " + statusPacote + ".";

        criarAlertaSeNaoExistir(
                prioridade,
                titulo,
                subtitulo,
                textoOuPadrao(pacote.getCodigo(), "-"),
                textoOuPadrao(pacote.getEquipamento(), "-"),
                textoOuPadrao(pacote.getDestinatario(), "-"),
                "Pacote",
                STATUS_NOVO
        );
    }

    @Transactional
    public void gerarAlertasPacotes() {
        if (!seuRastreioService.isConfigurado()) {
            return;
        }

        List<PacoteRastreio> pacotes = pacoteRastreioRepository.findAll();
        int processados = 0;

        for (PacoteRastreio pacote : pacotes) {
            if (processados >= LIMITE_PACOTES_POR_SINCRONIZACAO) {
                break;
            }
            if (pacote == null || textoOuVazio(pacote.getCodigo()).isBlank()) {
                continue;
            }
            if (pacoteJaEntregue(pacote.getCodigo())) {
                continue;
            }

            try {
                RastreioCorreiosResponse rastreio = seuRastreioService.rastrear(pacote.getCodigo());
                criarAlertaStatusPacote(pacote, rastreio);
                processados++;
            } catch (Exception ex) {
                log.warn("Falha ao sincronizar pacote {}: {}", pacote.getCodigo(), ex.getMessage());
            }
        }
    }

    private boolean pacoteJaEntregue(String codigoPacote) {
        return alertaRepository.existsByRastreadorAndTipoAndTitulo(
                codigoPacote,
                "Pacote",
                "Pacote entregue"
        );
    }

    @Transactional
    public void gerarAlertasCriticosAgendamentosAtrasados() {
        List<Agendamento> agendamentosAtrasados =
                agendamentoRepository.findByStatusAndDataAgendamentoBeforeOrderByDataAgendamentoAscHorarioInicioAsc(
                        StatusAgendamento.AGENDADO,
                        LocalDate.now()
                );

        for (Agendamento agendamento : agendamentosAtrasados) {
            if (temMovimentacaoDoAgendamento(agendamento)) {
                continue;
            }

            TipoAgendamento tipo = agendamento.getTipoAgendamento();
            if (tipo == null) continue;

            criarAlertaSeNaoExistir(
                    "Crítico",
                    tipoLabel(tipo) + " sem movimentação",
                    "Agendamento #" + agendamento.getId() + " venceu em "
                            + formatarDataHoraAgendamento(agendamento)
                            + " sem movimentação registrada.",
                    rastreadorLabel(agendamento),
                    equipamentoLabel(agendamento),
                    agendamento.getCliente(),
                    tipoLabel(tipo),
                    STATUS_NOVO
            );
        }
    }

    @Transactional
    public void gerarAlertasContratosProximosDoFim() {
        LocalDate hoje = LocalDate.now();
        LocalDate limite = hoje.plusMonths(1);
        List<Movimentacao> contratos =
                movimentacaoRepository.findByDataFimContratoBetweenOrderByDataFimContratoAsc(hoje, limite);

        for (Movimentacao movimentacao : contratos) {
            if (!contratoAindaAtivo(movimentacao)) {
                continue;
            }

            if (movimentacao.getDataFimContrato().isBefore(hoje)) {
                continue;
            }

            criarAlertaSeNaoExistir(
                    "Atenção",
                    "Contrato próximo do vencimento",
                    "Contrato do rastreador " + rastreadorLabel(movimentacao)
                            + " encerra em " + movimentacao.getDataFimContrato().format(DATA_FORMATTER) + ".",
                    rastreadorLabel(movimentacao),
                    veiculoLabel(movimentacao),
                    movimentacao.getCliente(),
                    "Contrato",
                    STATUS_NOVO
            );
        }
    }

    @Transactional
    public void gerarAlertasContratosVencidos() {
        List<Rastreador> rastreadores = rastreadorRepository.findByStatusOrderByIdAsc(StatusRastreador.CONTRATO_VENCIDO);

        for (Rastreador rastreador : rastreadores) {
            Movimentacao contrato = contratoService.buscarMovimentacaoContratoAtivo(rastreador.getId()).orElse(null);
            if (contrato == null || contrato.getDataFimContrato() == null) {
                continue;
            }

            criarAlertaSeNaoExistir(
                    "Atenção",
                    "Contrato vencido",
                    "Contrato do rastreador " + rastreador.getId()
                            + " venceu em " + contrato.getDataFimContrato().format(DATA_FORMATTER)
                            + ". Renove o contrato ou encerre a operação.",
                    rastreador.getId(),
                    veiculoLabel(contrato),
                    textoOuPadrao(contrato.getCliente(), "-"),
                    "Contrato",
                    STATUS_NOVO
            );
        }
    }

    @Transactional
    public void gerarAlertasOcorrenciasUrgentes() {
        List<Ocorrencia> abertas = ocorrenciaRepository.findByStatus_NomeIn(List.of("EM_ANDAMENTO", "URGENTE"));
        Status statusUrgente = statusOcorrenciaRepository.findByNome("URGENTE").orElse(null);
        if (statusUrgente == null) {
            return;
        }

        LocalDate hoje = LocalDate.now();
        for (Ocorrencia ocorrencia : abertas) {
            if (ocorrencia.getData() == null) {
                continue;
            }

            long diasAbertos = ChronoUnit.DAYS.between(ocorrencia.getData(), hoje);
            if (diasAbertos < 10) {
                continue;
            }

            if ("EM_ANDAMENTO".equals(ocorrencia.getStatus().getNome())) {
                ocorrencia.setStatus(statusUrgente);
                ocorrenciaRepository.save(ocorrencia);
            }

            if (diasAbertos % 10 == 0) {
                atualizarAlertaOcorrenciaUrgente(ocorrencia, diasAbertos);
            }
        }
    }

    @Transactional
    public void atualizarAlertaOcorrenciaUrgente(Ocorrencia ocorrencia, long diasAbertos) {
        String titulo = tituloAlertaOcorrencia(ocorrencia.getId());
        String subtitulo = "Ocorrência aberta há " + diasAbertos + " dias ("
                + formatarTipoOcorrencia(ocorrencia) + ").";

        List<Alerta> existentes = alertaRepository.findByTituloAndTipo(titulo, "Ocorrência");
        if (existentes.isEmpty()) {
            criarAlertaSeNaoExistir(
                    "Crítico",
                    titulo,
                    subtitulo,
                    textoOuPadrao(ocorrencia.getRastreadorId(), "-"),
                    textoOuPadrao(ocorrencia.getVeiculoPlaca(), "-"),
                    textoOuPadrao(ocorrencia.getResponsavel(), "-"),
                    "Ocorrência",
                    STATUS_NOVO
            );
            return;
        }

        Alerta alerta = existentes.get(0);
        alerta.setSubtitulo(subtitulo);
        alerta.setData(LocalDateTime.now());
        alerta.setStatus(STATUS_NOVO);
        alerta.setPrioridade("Crítico");
        alertaRepository.save(alerta);
    }

    @Transactional
    public void removerAlertaOcorrencia(Long ocorrenciaId) {
        List<Alerta> alertas = alertaRepository.findByTituloAndTipo(tituloAlertaOcorrencia(ocorrenciaId), "Ocorrência");
        alertaRepository.deleteAll(alertas);
    }

    private String tituloAlertaOcorrencia(Long ocorrenciaId) {
        return "Ocorrência urgente #" + ocorrenciaId;
    }

    private String formatarTipoOcorrencia(Ocorrencia ocorrencia) {
        if (ocorrencia.getTipoOcorrencia() == null || ocorrencia.getTipoOcorrencia().getNome() == null) {
            return "tipo não informado";
        }
        return switch (ocorrencia.getTipoOcorrencia().getNome()) {
            case "EQUIPAMENTO_DANIFICADO" -> "Equipamento danificado";
            case "EQUIPAMENTO_NAO_DEVOLVIDO" -> "Equipamento não devolvido";
            default -> ocorrencia.getTipoOcorrencia().getNome();
        };
    }

    @Transactional
    public void criarAlertaEquipamentoEmManutencao(Movimentacao movimentacao) {
        if (movimentacao == null || movimentacao.getEvento() != Evento.MANUTENCAO) {
            return;
        }

        Rastreador rastreador = movimentacao.getRastreador();
        if (rastreador == null || !manutencaoAtiva(rastreador, movimentacao)) {
            return;
        }

        removerAlertasManutencaoPreventiva(rastreador.getId());
        criarAlertaEquipamentoEmManutencao(rastreador, movimentacao);
    }

    @Transactional
    public void gerarAlertasManutencaoPreventiva() {
        LocalDateTime limiteUso = LocalDateTime.now().minusMonths(MESES_MANUTENCAO_PREVENTIVA);
        LocalDateTime limiteManutencaoRecente = LocalDateTime.now().minusMonths(MESES_MANUTENCAO_PREVENTIVA);
        List<Evento> eventosInstalacao = List.of(Evento.INSTALACAO, Evento.TRANSFERENCIA);

        List<Object[]> candidatos = movimentacaoRepository.findRastreadoresComPrimeiraInstalacaoAntesDe(
                eventosInstalacao,
                limiteUso
        );

        for (Object[] linha : candidatos) {
            if (linha == null || linha.length < 2 || linha[0] == null || linha[1] == null) {
                continue;
            }

            String rastreadorId = String.valueOf(linha[0]);
            LocalDateTime primeiraInstalacao = toLocalDateTime(linha[1]);
            if (primeiraInstalacao == null) {
                continue;
            }

            Rastreador rastreador = rastreadorRepository.findById(rastreadorId).orElse(null);
            if (rastreador == null) {
                continue;
            }

            StatusRastreador status = rastreador.getStatus();
            if (status == StatusRastreador.DANIFICADO
                    || status == StatusRastreador.EM_MANUTENCAO
                    || status == StatusRastreador.PRECISA_MANUTENCAO) {
                continue;
            }

            if (movimentacaoRepository.existsByRastreadorIdAndEventoAndDataOperacaoAfter(
                    rastreadorId,
                    Evento.MANUTENCAO,
                    limiteManutencaoRecente
            )) {
                continue;
            }

            long mesesUso = ChronoUnit.MONTHS.between(primeiraInstalacao.toLocalDate(), LocalDate.now());
            Movimentacao ultima = ultimaMovimentacaoRastreador(rastreadorId);

            criarAlertaSeNaoExistir(
                    "Atenção",
                    TITULO_MANUTENCAO_PREVENTIVA,
                    "Rastreador " + rastreadorId + " está em uso há " + mesesUso
                            + " meses. Agende manutenção preventiva.",
                    rastreadorId,
                    equipamentoLabel(rastreador, ultima),
                    ultima != null ? textoOuPadrao(ultima.getCliente(), "-") : "-",
                    "Manutenção",
                    STATUS_NOVO
            );
        }
    }

    @Transactional
    public void gerarAlertasStatusEquipamentos() {
        gerarAlertasEquipamentosEmManutencao();
        gerarAlertasEquipamentosPrecisaManutencao();
        gerarAlertasStatusEquipamento(
                StatusRastreador.DANIFICADO,
                "Crítico",
                "Equipamento danificado"
        );
    }

    @Transactional
    public void criarAlertaEquipamentoPrecisaManutencao(Rastreador rastreador, Movimentacao movimentacao) {
        if (rastreador == null) {
            return;
        }
        removerAlertasManutencaoPreventiva(rastreador.getId());
        criarAlertaEquipamentoPrecisaManutencaoInterno(rastreador, movimentacao);
    }

    @Transactional
    public void criarAlertaEquipamentoDanificado(Rastreador rastreador, Movimentacao movimentacao) {
        if (rastreador == null) {
            return;
        }
        String titulo = "Equipamento danificado";
        String subtitulo = "Rastreador " + rastreador.getId()
                + " foi danificado na retirada. Cliente responsabilizado.";
        String cliente = movimentacao != null ? textoOuPadrao(movimentacao.getCliente(), "-") : "-";

        criarAlertaSeNaoExistir(
                "Crítico",
                titulo,
                subtitulo,
                rastreador.getId(),
                equipamentoLabel(rastreador, movimentacao),
                cliente,
                "Equipamento",
                STATUS_NOVO
        );
    }

    public void deletarAlerta(Long id) {
        alertaRepository.deleteById(id);
    }

    private void criarAlertaSeNaoExistir(
            String prioridade,
            String titulo,
            String subtitulo,
            String rastreador,
            String veiculo,
            String cliente,
            String tipo,
            String status
    ) {
        boolean jaExiste = alertaRepository.existsByTituloAndSubtituloAndRastreadorAndClienteAndTipo(
                titulo,
                subtitulo,
                rastreador,
                cliente,
                tipo
        );
        if (jaExiste) return;

        Alerta alerta = new Alerta();
        alerta.setPrioridade(prioridade);
        alerta.setTitulo(titulo);
        alerta.setSubtitulo(subtitulo);
        alerta.setRastreador(rastreador);
        alerta.setVeiculo(veiculo);
        alerta.setCliente(cliente);
        alerta.setTipo(tipo);
        alerta.setData(LocalDateTime.now());
        alerta.setStatus(status);
        alertaRepository.save(alerta);
    }

    private void gerarAlertasEquipamentosEmManutencao() {
        List<Movimentacao> ultimasManutencoes = movimentacaoRepository.findRastreadoresComUltimaMovimentacaoManutencao();

        for (Movimentacao ultima : ultimasManutencoes) {
            Rastreador rastreador = ultima.getRastreador();
            if (rastreador == null || !manutencaoAtiva(rastreador, ultima)) {
                continue;
            }

            if (rastreador.getStatus() != StatusRastreador.EM_MANUTENCAO) {
                rastreador.setStatus(StatusRastreador.EM_MANUTENCAO);
                rastreadorRepository.save(rastreador);
            }
        }

        List<Rastreador> rastreadoresEmManutencao =
                rastreadorRepository.findByStatusOrderByIdAsc(StatusRastreador.EM_MANUTENCAO);

        for (Rastreador rastreador : rastreadoresEmManutencao) {
            Movimentacao ultima = ultimaMovimentacaoRastreador(rastreador.getId());
            criarAlertaEquipamentoEmManutencao(rastreador, ultima);
        }
    }

    private void gerarAlertasEquipamentosPrecisaManutencao() {
        List<Rastreador> rastreadores =
                rastreadorRepository.findByStatusOrderByIdAsc(StatusRastreador.PRECISA_MANUTENCAO);

        for (Rastreador rastreador : rastreadores) {
            Movimentacao ultima = ultimaMovimentacaoRastreador(rastreador.getId());
            criarAlertaEquipamentoPrecisaManutencaoInterno(rastreador, ultima);
        }
    }

    private void criarAlertaEquipamentoPrecisaManutencaoInterno(Rastreador rastreador, Movimentacao ultima) {
        String titulo = "Equipamento precisa de manutenção";
        String subtitulo = "Rastreador " + rastreador.getId() + " está com status "
                + statusLabel(StatusRastreador.PRECISA_MANUTENCAO) + ".";
        String cliente = ultima != null ? textoOuPadrao(ultima.getCliente(), "-") : "-";
        String tipo = "Manutenção";

        List<Alerta> existentes = alertaRepository.findByTituloAndSubtituloAndRastreadorAndCliente(
                titulo,
                subtitulo,
                rastreador.getId(),
                cliente
        );
        if (!existentes.isEmpty()) {
            return;
        }

        criarAlertaSeNaoExistir(
                "Atenção",
                titulo,
                subtitulo,
                rastreador.getId(),
                equipamentoLabel(rastreador, ultima),
                cliente,
                tipo,
                STATUS_NOVO
        );
    }

    private void removerAlertasManutencaoPreventiva(String rastreadorId) {
        if (rastreadorId == null || rastreadorId.isBlank()) {
            return;
        }

        List<Alerta> alertas = alertaRepository.findByTituloAndTipo(
                TITULO_MANUTENCAO_PREVENTIVA,
                "Manutenção"
        );
        List<Alerta> doRastreador = alertas.stream()
                .filter(alerta -> rastreadorId.equals(alerta.getRastreador()))
                .toList();
        if (!doRastreador.isEmpty()) {
            alertaRepository.deleteAll(doRastreador);
        }
    }

    private void criarAlertaEquipamentoEmManutencao(Rastreador rastreador, Movimentacao ultima) {
        String titulo = "Equipamento em manutenção";
        String subtitulo = "Rastreador " + rastreador.getId() + " está com status "
                + statusLabel(StatusRastreador.EM_MANUTENCAO) + ".";
        String cliente = ultima != null ? textoOuPadrao(ultima.getCliente(), "-") : "-";
        String tipo = "Manutenção";

        List<Alerta> existentes = alertaRepository.findByTituloAndSubtituloAndRastreadorAndCliente(
                titulo,
                subtitulo,
                rastreador.getId(),
                cliente
        );
        if (!existentes.isEmpty()) {
            boolean alterou = false;
            for (Alerta alerta : existentes) {
                if (!tipo.equals(alerta.getTipo())) {
                    alerta.setTipo(tipo);
                    alterou = true;
                }
            }
            if (alterou) {
                alertaRepository.saveAll(existentes);
            }
            return;
        }

        criarAlertaSeNaoExistir(
                "Informativo",
                titulo,
                subtitulo,
                rastreador.getId(),
                equipamentoLabel(rastreador, ultima),
                cliente,
                tipo,
                STATUS_NOVO
        );
    }

    private boolean manutencaoAtiva(Rastreador rastreador, Movimentacao ultima) {
        if (ultima == null || ultima.getEvento() != Evento.MANUTENCAO) {
            return false;
        }

        if (rastreador.getStatus() == StatusRastreador.EM_MANUTENCAO) {
            return true;
        }

        LocalDateTime atualizacao = rastreador.getUpdatedAt();
        LocalDateTime operacao = ultima.getDataOperacao();
        if (atualizacao != null && operacao != null && atualizacao.isAfter(operacao)) {
            return false;
        }

        StatusRastreador status = rastreador.getStatus();
        return status != StatusRastreador.DANIFICADO
                && status != StatusRastreador.PRECISA_MANUTENCAO
                && status != StatusRastreador.AGUARDANDO_RETIRADA
                && status != StatusRastreador.RETIRADA_AGENDADA;
    }

    private void gerarAlertasStatusEquipamento(
            StatusRastreador status,
            String prioridade,
            String titulo
    ) {
        List<Rastreador> rastreadores = rastreadorRepository.findByStatusOrderByIdAsc(status);

        for (Rastreador rastreador : rastreadores) {
            Movimentacao ultima = ultimaMovimentacaoRastreador(rastreador.getId());
            criarAlertaSeNaoExistir(
                    prioridade,
                    titulo,
                    "Rastreador " + rastreador.getId() + " está com status " + statusLabel(status) + ".",
                    rastreador.getId(),
                    equipamentoLabel(rastreador, ultima),
                    ultima != null ? textoOuPadrao(ultima.getCliente(), "-") : "-",
                    "Equipamento",
                    STATUS_NOVO
            );
        }
    }

    private Movimentacao ultimaMovimentacaoRastreador(String rastreadorId) {
        return movimentacaoRepository
                .findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(rastreadorId)
                .orElse(null);
    }

    private LocalDateTime toLocalDateTime(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof LocalDateTime localDateTime) {
            return localDateTime;
        }
        if (value instanceof Timestamp timestamp) {
            return timestamp.toLocalDateTime();
        }
        if (value instanceof java.util.Date date) {
            return LocalDateTime.ofInstant(date.toInstant(), ZoneId.systemDefault());
        }
        return null;
    }

    private boolean temMovimentacaoDoAgendamento(Agendamento agendamento) {
        if (movimentacaoRepository.existsByAgendamentoId(agendamento.getId())) {
            return true;
        }
        if (agendamento.getRastreador() == null || agendamento.getTipoAgendamento() == null) {
            return false;
        }

        LocalDateTime inicioDoDia = agendamento.getDataAgendamento().atStartOfDay();
        LocalDateTime fimDoDia = agendamento.getDataAgendamento().plusDays(1).atStartOfDay();
        return movimentacaoRepository.existsMovimentacaoNoPeriodo(
                agendamento.getRastreador().getId(),
                Evento.valueOf(agendamento.getTipoAgendamento().name()),
                inicioDoDia,
                fimDoDia
        );
    }

    private boolean contratoAindaAtivo(Movimentacao movimentacao) {
        if (movimentacao.getRastreador() == null) {
            return true;
        }

        String rastreadorId = movimentacao.getRastreador().getId();
        Movimentacao ultima = movimentacaoRepository
                .findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(rastreadorId)
                .orElse(null);
        if (ultima == null) {
            return true;
        }

        return ultima.getEvento() != Evento.RETIRADA
                && Objects.equals(ultima.getDataFimContrato(), movimentacao.getDataFimContrato())
                && Objects.equals(textoOuVazio(ultima.getCliente()), textoOuVazio(movimentacao.getCliente()));
    }

    private String prioridadePacote(String statusPacote, RastreioCorreiosResponse rastreio) {
        if ("Entregue".equalsIgnoreCase(statusPacote)) {
            return "Informativo";
        }
        if (isStatusPacoteProblema(statusPacote) && isProblemaOperacionalPacote(rastreio)) {
            return "Atenção";
        }
        return null;
    }

    private boolean isStatusPacoteProblema(String statusPacote) {
        String normalizado = normalizarTexto(statusPacote);
        return normalizado.contains("problema")
                || normalizado.contains("devolvido")
                || normalizado.contains("nao entregue")
                || normalizado.contains("recusado")
                || normalizado.contains("extraviado");
    }

    private boolean isProblemaOperacionalPacote(RastreioCorreiosResponse rastreio) {
        String texto = normalizarTexto(String.join(" ",
                textoOuVazio(rastreio.local()),
                textoOuVazio(rastreio.mensagem())
        ));

        return !texto.contains("configure seurastreio_api_key")
                && !texto.contains("chave seurastreio")
                && !texto.contains("limite de consultas")
                && !texto.contains("rastreio indisponivel");
    }

    private String prioridadeAgendamento(TipoAgendamento tipo) {
        if (tipo == TipoAgendamento.MANUTENCAO) {
            return "Atenção";
        }
        return "Informativo";
    }

    private String tipoLabel(TipoAgendamento tipo) {
        return switch (tipo) {
            case INSTALACAO -> "Instalação";
            case RETIRADA -> "Retirada";
            case MANUTENCAO -> "Manutenção";
        };
    }

    private String formatarDataHoraAgendamento(Agendamento agendamento) {
        String data = agendamento.getDataAgendamento() != null
                ? agendamento.getDataAgendamento().format(DATA_FORMATTER)
                : "data não informada";
        String hora = agendamento.getHorarioInicio() != null
                ? agendamento.getHorarioInicio().format(HORA_FORMATTER)
                : "horário não informado";
        return data + " às " + hora;
    }

    private String rastreadorLabel(Agendamento agendamento) {
        if (agendamento.getRastreador() != null) {
            return agendamento.getRastreador().getId();
        }
        return "-";
    }

    private String rastreadorLabel(Movimentacao movimentacao) {
        if (movimentacao.getRastreador() != null) {
            return movimentacao.getRastreador().getId();
        }
        return "-";
    }

    private String veiculoLabel(Movimentacao movimentacao) {
        String veiculo = textoOuVazio(movimentacao.getVeiculo());
        String placa = textoOuVazio(movimentacao.getPlaca());
        if (!veiculo.isBlank() && !placa.isBlank()) {
            return veiculo + "\n" + placa;
        }
        return textoOuPadrao(veiculo + placa, "-");
    }

    private String equipamentoLabel(Rastreador rastreador, Movimentacao ultima) {
        if (ultima != null) {
            String veiculo = veiculoLabel(ultima);
            if (!"-".equals(veiculo)) {
                return veiculo;
            }
        }

        String marca = textoOuVazio(rastreador.getMarca());
        String modelo = textoOuVazio(rastreador.getModelo());
        String label = (marca + " " + modelo).trim();
        return label.isBlank() ? rastreador.getId() : label;
    }

    private String statusLabel(StatusRastreador status) {
        return switch (status) {
            case DISPONIVEL -> "Disponível";
            case EM_USO -> "Em uso";
            case EM_MANUTENCAO -> "Em manutenção";
            case PRECISA_MANUTENCAO -> "Precisa de manutenção";
            case DANIFICADO -> "Danificado";
            case AGUARDANDO_RETIRADA -> "Aguardando retirada";
            case RETIRADA_AGENDADA -> "Retirada agendada";
            case CONTRATO_VENCIDO -> "Contrato vencido";
            case NAO_RECUPERADO -> "Não recuperado";
        };
    }

    private String equipamentoLabel(Agendamento agendamento) {
        if (agendamento.getKit() != null && agendamento.getKit().getNome() != null) {
            return agendamento.getKit().getNome();
        }
        if (agendamento.getRastreador() != null) {
            String marca = agendamento.getRastreador().getMarca() != null ? agendamento.getRastreador().getMarca() : "";
            String modelo = agendamento.getRastreador().getModelo() != null ? agendamento.getRastreador().getModelo() : "";
            String label = (marca + " " + modelo).trim();
            return !label.isBlank() ? label : agendamento.getRastreador().getId();
        }
        if (agendamento.getAcessorio() != null) {
            String tipo = agendamento.getAcessorio().getTipoAcessorio() != null
                    ? agendamento.getAcessorio().getTipoAcessorio().getNome()
                    : "";
            String nome = agendamento.getAcessorio().getNome() != null ? agendamento.getAcessorio().getNome() : "";
            String identificador = agendamento.getAcessorio().getIdentificador() != null
                    ? agendamento.getAcessorio().getIdentificador()
                    : "";
            String label = primeiroTexto(tipo, nome, identificador);
            return label != null ? label : "Acessório";
        }
        return "-";
    }

    private String primeiroTexto(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }

    private String textoOuVazio(String value) {
        return value == null ? "" : value.trim();
    }

    private String textoOuPadrao(String value, String padrao) {
        String texto = textoOuVazio(value);
        return texto.isBlank() ? padrao : texto;
    }

    private String normalizarTexto(String value) {
        return textoOuVazio(value)
                .toLowerCase()
                .replace("ã", "a")
                .replace("á", "a")
                .replace("à", "a")
                .replace("â", "a")
                .replace("é", "e")
                .replace("ê", "e")
                .replace("í", "i")
                .replace("ó", "o")
                .replace("ô", "o")
                .replace("õ", "o")
                .replace("ú", "u")
                .replace("ç", "c");
    }

    private AlertaResponseDTO toDTO(Alerta alerta) {
        return new AlertaResponseDTO(
                alerta.getId(),
                alerta.getPrioridade(),
                alerta.getTitulo(),
                alerta.getSubtitulo(),
                alerta.getRastreador(),
                alerta.getVeiculo(),
                alerta.getCliente(),
                alerta.getTipo(),
                alerta.getData(),
                alerta.getStatus()
        );
    }
}
