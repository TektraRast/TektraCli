package com.tektra.Backend.services;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;
import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.ocorrencia.Ocorrencia;
import com.tektra.Backend.domain.ocorrencia.Status;
import com.tektra.Backend.domain.ocorrencia.Tipo;
import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.domain.cliente.ClienteRepository;
import com.tektra.Backend.domain.ocorrencia.dto.ResolverOcorrenciaResponse;
import com.tektra.Backend.domain.ocorrencia.dto.ResponsavelOcorrenciaOption;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.repositories.OcorrenciaRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import com.tektra.Backend.repositories.StatusRepository;
import com.tektra.Backend.repositories.TipoOcorrenciaRepository;
import com.tektra.Backend.repositories.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class OcorrenciaService {

    private static final String STATUS_EM_ANDAMENTO = "EM_ANDAMENTO";
    private static final String STATUS_URGENTE = "URGENTE";
    private static final String STATUS_RESOLVIDO = "RESOLVIDO";
    private static final String TIPO_EQUIPAMENTO_NAO_DEVOLVIDO = "EQUIPAMENTO_NAO_DEVOLVIDO";

    private final OcorrenciaRepository ocorrenciaRepository;
    private final StatusRepository statusRepository;
    private final TipoOcorrenciaRepository tipoRepository;
    private final RastreadorRepository rastreadorRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final AcessorioRepository acessorioRepository;
    private final AlertaService alertaService;
    private final UserRepository userRepository;
    private final ClienteRepository clienteRepository;

    public OcorrenciaService(
            OcorrenciaRepository ocorrenciaRepository,
            StatusRepository statusRepository,
            TipoOcorrenciaRepository tipoRepository,
            RastreadorRepository rastreadorRepository,
            MovimentacaoRepository movimentacaoRepository,
            AcessorioRepository acessorioRepository,
            AlertaService alertaService,
            UserRepository userRepository,
            ClienteRepository clienteRepository
    ) {
        this.ocorrenciaRepository = ocorrenciaRepository;
        this.statusRepository = statusRepository;
        this.tipoRepository = tipoRepository;
        this.rastreadorRepository = rastreadorRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.acessorioRepository = acessorioRepository;
        this.alertaService = alertaService;
        this.userRepository = userRepository;
        this.clienteRepository = clienteRepository;
    }

    @Transactional(readOnly = true)
    public List<ResponsavelOcorrenciaOption> listarResponsaveisOpcoes() {
        List<ResponsavelOcorrenciaOption> opcoes = new ArrayList<>();

        for (User user : userRepository.findAll(Sort.by(Sort.Direction.ASC, "name"))) {
            if (user.getName() == null || user.getName().isBlank()) {
                continue;
            }
            opcoes.add(new ResponsavelOcorrenciaOption(
                    user.getId().toString(),
                    user.getName().trim(),
                    "FUNCIONARIO"
            ));
        }

        for (Cliente cliente : clienteRepository.findAll(Sort.by(Sort.Direction.ASC, "nome"))) {
            if (!Boolean.TRUE.equals(cliente.getAtivo()) || cliente.getNome() == null || cliente.getNome().isBlank()) {
                continue;
            }
            opcoes.add(new ResponsavelOcorrenciaOption(
                    cliente.getId().toString(),
                    cliente.getNome().trim(),
                    "CLIENTE"
            ));
        }

        opcoes.sort(Comparator.comparing(ResponsavelOcorrenciaOption::nome, String.CASE_INSENSITIVE_ORDER));
        return opcoes;
    }

    public Ocorrencia criar(
            String veiculoPlaca,
            String responsavel,
            String instalador,
            String nomeStatus,
            String nomeTipo
    ) {
        return criar(veiculoPlaca, responsavel, instalador, nomeStatus, nomeTipo, null, null, null);
    }

    public Ocorrencia criar(
            String veiculoPlaca,
            String responsavel,
            String instalador,
            String nomeStatus,
            String nomeTipo,
            String descricao
    ) {
        return criar(veiculoPlaca, responsavel, instalador, nomeStatus, nomeTipo, descricao, null, null);
    }

    @Transactional
    public Ocorrencia criar(
            String veiculoPlaca,
            String responsavel,
            String instalador,
            String nomeStatus,
            String nomeTipo,
            String descricao,
            String rastreadorId,
            Long movimentacaoId
    ) {
        Status status = statusRepository.findByNome(STATUS_EM_ANDAMENTO)
                .orElseThrow(() -> new RuntimeException("Status não encontrado"));

        Tipo tipo = tipoRepository.findByNome(nomeTipo)
                .orElseThrow(() -> new RuntimeException("Tipo não encontrado"));

        Ocorrencia ocorrencia = new Ocorrencia();
        ocorrencia.setVeiculoPlaca(normalizarTextoOpcional(veiculoPlaca));
        ocorrencia.setResponsavel(normalizarTextoObrigatorio(responsavel));
        ocorrencia.setInstalador(normalizarTextoOpcional(instalador));
        ocorrencia.setData(LocalDate.now());
        ocorrencia.setStatus(status);
        ocorrencia.setTipoOcorrencia(tipo);
        ocorrencia.setDescricao(descricao);
        ocorrencia.setRastreadorId(rastreadorId);
        ocorrencia.setMovimentacaoId(movimentacaoId);

        return ocorrenciaRepository.save(ocorrencia);
    }

    @Transactional
    public List<Ocorrencia> listar() {
        return processarLista(ocorrenciaRepository.findAllByOrderByIdDesc());
    }

    @Transactional
    public List<Ocorrencia> filtrar(Long statusId, Long tipoId) {
        List<Ocorrencia> lista;
        if (statusId != null && tipoId != null) {
            lista = ocorrenciaRepository.findEnrichedByStatus_IdAndTipoOcorrencia_IdOrderByIdAsc(statusId, tipoId);
        } else if (statusId != null) {
            lista = ocorrenciaRepository.findEnrichedByStatus_IdOrderByIdAsc(statusId);
        } else if (tipoId != null) {
            lista = ocorrenciaRepository.findEnrichedByTipoOcorrencia_IdOrderByIdAsc(tipoId);
        } else {
            lista = ocorrenciaRepository.findAllEnrichedOrderByIdAsc();
        }
        return processarLista(lista);
    }

    @Transactional
    public Ocorrencia atualizar(
            Long id,
            String veiculoPlaca,
            String responsavel,
            String instalador,
            String nomeStatus,
            String nomeTipo,
            String descricao
    ) {
        Ocorrencia ocorrencia = buscarOcorrencia(id);

        Status status = statusRepository.findByNome(nomeStatus)
                .orElseThrow(() -> new RuntimeException("Status não encontrado"));

        Tipo tipo = tipoRepository.findByNome(nomeTipo)
                .orElseThrow(() -> new RuntimeException("Tipo não encontrado"));

        ocorrencia.setVeiculoPlaca(normalizarTextoOpcional(veiculoPlaca));
        ocorrencia.setResponsavel(normalizarTextoObrigatorio(responsavel));
        ocorrencia.setInstalador(normalizarTextoOpcional(instalador));
        ocorrencia.setStatus(status);
        ocorrencia.setTipoOcorrencia(tipo);
        ocorrencia.setDescricao(descricao);

        Ocorrencia salva = ocorrenciaRepository.save(ocorrencia);
        if (STATUS_RESOLVIDO.equals(status.getNome())) {
            alertaService.removerAlertaOcorrencia(salva.getId());
        }
        return salva;
    }

    @Transactional
    public ResolverOcorrenciaResponse resolver(Long id, Boolean equipamentoRecuperado) {
        Ocorrencia ocorrencia = buscarOcorrencia(id);
        String statusAtual = ocorrencia.getStatus().getNome();

        if (STATUS_RESOLVIDO.equals(statusAtual)) {
            throw new IllegalArgumentException("Esta ocorrência já está resolvida.");
        }

        processarEscalacaoUrgencia(ocorrencia);

        String mensagem = "Ocorrência resolvida com sucesso.";
        if (TIPO_EQUIPAMENTO_NAO_DEVOLVIDO.equals(ocorrencia.getTipoOcorrencia().getNome())) {
            if (equipamentoRecuperado == null) {
                throw new IllegalArgumentException("Informe se o equipamento foi recuperado.");
            }
            ocorrencia.setEquipamentoRecuperado(equipamentoRecuperado);
            if (ocorrencia.getRastreadorId() != null && !ocorrencia.getRastreadorId().isBlank()) {
                mensagem = aplicarRecuperacaoEquipamento(
                        ocorrencia.getRastreadorId(),
                        equipamentoRecuperado,
                        ocorrencia.getMovimentacaoId()
                );
            }
        }

        Status resolvido = statusRepository.findByNome(STATUS_RESOLVIDO)
                .orElseThrow(() -> new RuntimeException("Status não encontrado"));
        ocorrencia.setStatus(resolvido);
        ocorrenciaRepository.save(ocorrencia);
        alertaService.removerAlertaOcorrencia(ocorrencia.getId());

        return new ResolverOcorrenciaResponse(mensagem, STATUS_RESOLVIDO);
    }

    @Transactional
    public ResolverOcorrenciaResponse marcarEquipamentoRecuperado(Long id) {
        Ocorrencia ocorrencia = buscarOcorrencia(id);

        if (!STATUS_RESOLVIDO.equals(ocorrencia.getStatus().getNome())) {
            throw new IllegalArgumentException("Apenas ocorrências resolvidas podem registrar recuperação posterior.");
        }
        if (!TIPO_EQUIPAMENTO_NAO_DEVOLVIDO.equals(ocorrencia.getTipoOcorrencia().getNome())) {
            throw new IllegalArgumentException("Esta ocorrência não envolve equipamento não devolvido.");
        }
        if (!Boolean.FALSE.equals(ocorrencia.getEquipamentoRecuperado())) {
            throw new IllegalArgumentException("O equipamento desta ocorrência já foi marcado como recuperado.");
        }
        if (ocorrencia.getRastreadorId() == null || ocorrencia.getRastreadorId().isBlank()) {
            throw new IllegalArgumentException("Ocorrência sem rastreador vinculado.");
        }

        String mensagem = aplicarRecuperacaoEquipamento(
                ocorrencia.getRastreadorId(),
                true,
                ocorrencia.getMovimentacaoId()
        );
        ocorrencia.setEquipamentoRecuperado(true);
        ocorrenciaRepository.save(ocorrencia);

        return new ResolverOcorrenciaResponse(mensagem, STATUS_RESOLVIDO);
    }

    public void deletar(Long id) {
        Ocorrencia ocorrencia = buscarOcorrencia(id);
        alertaService.removerAlertaOcorrencia(ocorrencia.getId());
        ocorrenciaRepository.delete(ocorrencia);
    }

    @Transactional
    public void processarEscalacaoUrgencia(Ocorrencia ocorrencia) {
        if (ocorrencia == null || ocorrencia.getData() == null) {
            return;
        }
        if (STATUS_RESOLVIDO.equals(ocorrencia.getStatus().getNome())) {
            return;
        }

        long diasAbertos = ChronoUnit.DAYS.between(ocorrencia.getData(), LocalDate.now());
        if (diasAbertos < 10) {
            return;
        }

        if (STATUS_EM_ANDAMENTO.equals(ocorrencia.getStatus().getNome())) {
            Status urgente = statusRepository.findByNome(STATUS_URGENTE)
                    .orElseThrow(() -> new RuntimeException("Status não encontrado"));
            ocorrencia.setStatus(urgente);
            ocorrenciaRepository.save(ocorrencia);
        }
    }

    private List<Ocorrencia> processarLista(List<Ocorrencia> lista) {
        for (Ocorrencia ocorrencia : lista) {
            processarEscalacaoUrgencia(ocorrencia);
        }
        return lista.stream()
                .sorted(Comparator.comparing(Ocorrencia::getId))
                .toList();
    }

    private Ocorrencia buscarOcorrencia(Long id) {
        return ocorrenciaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Ocorrência não encontrada"));
    }

    private String aplicarRecuperacaoEquipamento(String rastreadorId, boolean recuperado, Long movimentacaoId) {
        Rastreador rastreador = rastreadorRepository.findById(rastreadorId)
                .orElseThrow(() -> new IllegalArgumentException("Rastreador não encontrado."));

        Movimentacao movimentacao = buscarMovimentacaoRetirada(rastreadorId, movimentacaoId);
        if (movimentacao != null) {
            movimentacao.setEquipamentoRecuperado(recuperado);
            movimentacaoRepository.save(movimentacao);
        }

        if (recuperado) {
            rastreador.setStatus(StatusRastreador.DISPONIVEL);
            rastreadorRepository.save(rastreador);
            devolverAcessoriosAoEstoque(rastreadorId);
            return "Equipamento retornado ao estoque";
        }

        rastreador.setStatus(StatusRastreador.NAO_RECUPERADO);
        rastreadorRepository.save(rastreador);
        return "Equipamento marcado como não recuperado";
    }

    private Movimentacao buscarMovimentacaoRetirada(String rastreadorId, Long movimentacaoId) {
        if (movimentacaoId != null) {
            return movimentacaoRepository.findById(movimentacaoId)
                    .filter(mov -> mov.getEvento() == Evento.RETIRADA)
                    .orElse(null);
        }

        return movimentacaoRepository.findByRastreadorIdOrderByDataOperacaoDesc(rastreadorId).stream()
                .filter(mov -> mov.getEvento() == Evento.RETIRADA)
                .findFirst()
                .orElse(null);
    }

    private void devolverAcessoriosAoEstoque(String rastreadorId) {
        List<Acessorio> vinculados = acessorioRepository.findByRastreadorVinculado(rastreadorId);
        for (Acessorio acessorio : vinculados) {
            acessorio.setRastreadorVinculado(null);
            acessorio.setStatus(StatusAcessorio.EM_ESTOQUE);
        }
        if (!vinculados.isEmpty()) {
            acessorioRepository.saveAll(vinculados);
        }
    }

    private String normalizarTextoOpcional(String valor) {
        if (valor == null) {
            return null;
        }
        String texto = valor.trim();
        return texto.isEmpty() ? null : texto;
    }

    private String normalizarTextoObrigatorio(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException("Responsável é obrigatório.");
        }
        return valor.trim();
    }
}
