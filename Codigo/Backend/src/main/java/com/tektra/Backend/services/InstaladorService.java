package com.tektra.Backend.services;

import com.tektra.Backend.domain.instalador.Instalador;
import com.tektra.Backend.domain.instalador.dto.AtualizarInstaladorRequest;
import com.tektra.Backend.domain.instalador.dto.CriarInstaladorRequest;
import com.tektra.Backend.domain.instalador.dto.InstaladorResponse;
import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.repositories.InstaladorRepository;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class InstaladorService {

    private static final List<Evento> EVENTOS_PAGAVEIS = MovimentacaoService.EVENTOS_PAGAVEIS_INSTALADOR;

    private final InstaladorRepository instaladorRepository;
    private final MovimentacaoRepository movimentacaoRepository;

    public InstaladorService(
            InstaladorRepository instaladorRepository,
            MovimentacaoRepository movimentacaoRepository
    ) {
        this.instaladorRepository = instaladorRepository;
        this.movimentacaoRepository = movimentacaoRepository;
    }

    @Transactional(readOnly = true)
    public List<InstaladorResponse> listarTodos() {
        Map<UUID, Long> pagamentosAbertos = carregarPagamentosEmAbertoPorInstalador();
        return instaladorRepository.findAllByOrderByUpdatedAtDesc()
                .stream()
                .map(instalador -> InstaladorResponse.from(
                        instalador,
                        pagamentosAbertos.getOrDefault(instalador.getId(), 0L)
                ))
                .sorted(Comparator
                        .comparingLong(InstaladorResponse::pagamentosEmAberto).reversed()
                        .thenComparing(InstaladorResponse::updatedAt, Comparator.reverseOrder()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InstaladorResponse> listarAtivos() {
        Map<UUID, Long> pagamentosAbertos = carregarPagamentosEmAbertoPorInstalador();
        return instaladorRepository.findByAtivoTrueOrderByUpdatedAtDesc()
                .stream()
                .map(instalador -> InstaladorResponse.from(
                        instalador,
                        pagamentosAbertos.getOrDefault(instalador.getId(), 0L)
                ))
                .sorted(Comparator
                        .comparingLong(InstaladorResponse::pagamentosEmAberto).reversed()
                        .thenComparing(InstaladorResponse::updatedAt, Comparator.reverseOrder()))
                .toList();
    }

    @Transactional(readOnly = true)
    public InstaladorResponse buscarPorId(UUID id) {
        Instalador instalador = instaladorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Instalador não encontrado"));
        long pagamentosEmAberto = movimentacaoRepository.countPagamentosEmAbertoByInstaladorId(id, EVENTOS_PAGAVEIS);
        return InstaladorResponse.from(instalador, pagamentosEmAberto);
    }

    @Transactional
    public InstaladorResponse criar(CriarInstaladorRequest request) {
        Instalador instalador = new Instalador();
        instalador.setNomeCompleto(request.nomeCompleto());
        instalador.setTelefone(request.telefone());
        instalador.setEmail(request.email());
        instalador.setCep(request.cep());
        instalador.setEndereco(request.endereco());
        instalador.setNumero(request.numero());
        instalador.setComplemento(request.complemento());
        instalador.setBairro(request.bairro());
        instalador.setCidade(request.cidade());
        instalador.setEstado(request.estado());
        instalador.setValorInstalacao(request.valorInstalacao());
        instalador.setValorManutencao(request.valorManutencao());
        instalador.setValorRetirada(request.valorRetirada());
        instalador.setObservacoes(request.observacoes());
        instalador.setAtivo(true);

        return InstaladorResponse.from(instaladorRepository.save(instalador));
    }

    @Transactional
    public InstaladorResponse atualizar(UUID id, AtualizarInstaladorRequest request) {
        Instalador instalador = instaladorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Instalador não encontrado"));

        instalador.setNomeCompleto(request.nomeCompleto());
        instalador.setTelefone(request.telefone());
        instalador.setEmail(request.email());
        instalador.setCep(request.cep());
        instalador.setEndereco(request.endereco());
        instalador.setNumero(request.numero());
        instalador.setComplemento(request.complemento());
        instalador.setBairro(request.bairro());
        instalador.setCidade(request.cidade());
        instalador.setEstado(request.estado());
        instalador.setValorInstalacao(request.valorInstalacao());
        instalador.setValorManutencao(request.valorManutencao());
        instalador.setValorRetirada(request.valorRetirada());
        instalador.setObservacoes(request.observacoes());
        instalador.setAtivo(request.ativo());

        long pagamentosEmAberto = movimentacaoRepository.countPagamentosEmAbertoByInstaladorId(id, EVENTOS_PAGAVEIS);
        return InstaladorResponse.from(instaladorRepository.save(instalador), pagamentosEmAberto);
    }

    @Transactional
    public void desativar(UUID id) {
        Instalador instalador = instaladorRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Instalador não encontrado"));
        instalador.setAtivo(false);
        instaladorRepository.save(instalador);
    }

    private Map<UUID, Long> carregarPagamentosEmAbertoPorInstalador() {
        Map<UUID, Long> mapa = new HashMap<>();
        for (Object[] row : movimentacaoRepository.countPagamentosEmAbertoPorInstalador(EVENTOS_PAGAVEIS)) {
            mapa.put((UUID) row[0], (Long) row[1]);
        }
        return mapa;
    }
}
