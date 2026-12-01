package com.tektra.Backend.infra.seed;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.Categoria;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;
import com.tektra.Backend.domain.alerta.Alerta;
import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.domain.cliente.ClienteRepository;
import com.tektra.Backend.domain.correios.PacoteRastreio;
import com.tektra.Backend.domain.equipamento.Marca;
import com.tektra.Backend.domain.equipamento.Modelo;
import com.tektra.Backend.domain.equipamento.Tipo;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.domain.instalador.Instalador;
import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.movimentacao.TipoContrato;
import com.tektra.Backend.domain.movimentacao.TipoOperacao;
import com.tektra.Backend.domain.ocorrencia.Ocorrencia;
import com.tektra.Backend.domain.ocorrencia.Status;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.repositories.*;
import com.tektra.Backend.domain.alerta.AlertaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

/**
 * Popula o banco com registros de demonstração suficientes para testar a paginação
 * (3ª página) em todas as telas com tabela.
 *
 * Idempotente: só cria registros com prefixos reconhecíveis (SEED-PAG-*, seed.pag*).
 */
@Component
public class PaginationDemoSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(PaginationDemoSeeder.class);

    static final String DEMO_CLIENTE = "Cliente Demo Paginação";
    static final String DEMO_INSTALADOR = "Instalador Demo Paginação";
    static final String DEMO_RASTREADOR_HIST = "SEED-PAG-HIST";
    static final String SEED_MARCA_PREFIX = "Seed Pag Marca ";
    static final String SEED_TIPO_PREFIX = "Seed Pag Tipo ";
    static final String SEED_KIT_PREFIX = "Seed Pag Kit ";

    private final UserRepository userRepository;
    private final InstaladorRepository instaladorRepository;
    private final ClienteRepository clienteRepository;
    private final RastreadorRepository rastreadorRepository;
    private final MarcaRepository marcaRepository;
    private final ModeloRepository modeloRepository;
    private final TipoRepository tipoRepository;
    private final KitRepository kitRepository;
    private final AcessorioRepository acessorioRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final AlertaRepository alertaRepository;
    private final OcorrenciaRepository ocorrenciaRepository;
    private final PacoteRastreioRepository pacoteRastreioRepository;
    private final StatusRepository statusRepository;
    private final TipoOcorrenciaRepository tipoOcorrenciaRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${tektra.seed.pagination.enabled:false}")
    private boolean enabled;

    public PaginationDemoSeeder(
            UserRepository userRepository,
            InstaladorRepository instaladorRepository,
            ClienteRepository clienteRepository,
            RastreadorRepository rastreadorRepository,
            MarcaRepository marcaRepository,
            ModeloRepository modeloRepository,
            TipoRepository tipoRepository,
            KitRepository kitRepository,
            AcessorioRepository acessorioRepository,
            MovimentacaoRepository movimentacaoRepository,
            AlertaRepository alertaRepository,
            OcorrenciaRepository ocorrenciaRepository,
            PacoteRastreioRepository pacoteRastreioRepository,
            StatusRepository statusRepository,
            TipoOcorrenciaRepository tipoOcorrenciaRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.instaladorRepository = instaladorRepository;
        this.clienteRepository = clienteRepository;
        this.rastreadorRepository = rastreadorRepository;
        this.marcaRepository = marcaRepository;
        this.modeloRepository = modeloRepository;
        this.tipoRepository = tipoRepository;
        this.kitRepository = kitRepository;
        this.acessorioRepository = acessorioRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.alertaRepository = alertaRepository;
        this.ocorrenciaRepository = ocorrenciaRepository;
        this.pacoteRastreioRepository = pacoteRastreioRepository;
        this.statusRepository = statusRepository;
        this.tipoOcorrenciaRepository = tipoOcorrenciaRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) {
            return;
        }

        log.info("Iniciando seed de paginação (demo)...");

        seedMarcas(27);
        Marca marcaBase = marcaRepository.findAll().stream()
                .filter(m -> m.getNome().startsWith(SEED_MARCA_PREFIX))
                .findFirst()
                .orElseGet(() -> marcaRepository.save(new Marca(SEED_MARCA_PREFIX + "01", true)));

        seedModelos(marcaBase, 27);
        seedTiposAcessorio(27);
        seedKits(27);

        seedUsuarios(25);
        Instalador instaladorDemo = seedInstaladores(25);
        seedClientes(20);
        seedRastreadoresGerais(27);

        Tipo tipoGenerico = tipoRepository.findAll().stream()
                .filter(t -> t.getNome().startsWith(SEED_TIPO_PREFIX))
                .findFirst()
                .orElseGet(() -> tipoRepository.save(new Tipo(SEED_TIPO_PREFIX + "01", true)));

        seedChips(27);
        seedAcessoriosGenericos(tipoGenerico, 27);
        seedAcessoriosRastreadorHistorico(16);

        seedMovimentacoesGerais(22, instaladorDemo);
        seedMovimentacoesClienteDemo(17);
        seedMovimentacoesInstaladorDemo(instaladorDemo, 17);
        seedMovimentacoesHistoricoRastreador(16);

        seedAlertas(22);
        seedOcorrenciasGerais(22);
        seedOcorrenciasInstaladorDemo(17);
        seedPacotesCorreios(25);

        log.info("Seed de paginação concluído.");
    }

    private void seedUsuarios(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String login = String.format("seed.pag%02d", i);
            if (userRepository.existsByLogin(login)) {
                continue;
            }
            User user = new User(
                    login,
                    "Usuário Demo Pag " + i,
                    passwordEncoder.encode("admin123"),
                    i % 3 == 0 ? UserRole.ADMIN : UserRole.USER,
                    "(11) 9" + String.format("%04d", 1000 + i) + "-" + String.format("%04d", i)
            );
            userRepository.save(user);
        }
    }

    private Instalador seedInstaladores(int alvo) {
        Instalador demo = null;
        for (int i = 1; i <= alvo; i++) {
            String nome = i == 1 ? DEMO_INSTALADOR : "Instalador Seed Pag " + String.format("%02d", i);
            boolean exists = instaladorRepository.findAll().stream()
                    .anyMatch(inst -> inst.getNomeCompleto().equals(nome));
            if (exists) {
                if (i == 1) {
                    demo = instaladorRepository.findAll().stream()
                            .filter(inst -> inst.getNomeCompleto().equals(DEMO_INSTALADOR))
                            .findFirst()
                            .orElse(null);
                }
                continue;
            }
            Instalador inst = new Instalador();
            inst.setNomeCompleto(nome);
            inst.setTelefone("(11) 98765-" + String.format("%04d", i));
            inst.setEmail("instalador.pag" + i + "@demo.tektra.local");
            inst.setCep("01310-100");
            inst.setEndereco("Av. Paulista");
            inst.setNumero(String.valueOf(100 + i));
            inst.setBairro("Bela Vista");
            inst.setCidade("São Paulo");
            inst.setEstado("SP");
            inst.setValorInstalacao(new BigDecimal("150.00"));
            inst.setValorManutencao(new BigDecimal("80.00"));
            inst.setValorRetirada(new BigDecimal("120.00"));
            inst.setAtivo(true);
            Instalador salvo = instaladorRepository.save(inst);
            if (i == 1) {
                demo = salvo;
            }
        }
        if (demo == null) {
            demo = instaladorRepository.findAll().stream()
                    .filter(inst -> inst.getNomeCompleto().equals(DEMO_INSTALADOR))
                    .findFirst()
                    .orElseThrow();
        }
        return demo;
    }

    private void seedClientes(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String nome = i == 1 ? DEMO_CLIENTE : "Cliente Seed Pag " + String.format("%02d", i);
            String cpf = String.format("%03d.%03d.%03d-%02d", 900 + (i / 100), (i * 7) % 1000, (i * 13) % 1000, i % 100);
            if (clienteRepository.findAll().stream().anyMatch(c -> c.getNome().equals(nome))) {
                continue;
            }
            if (clienteRepository.findAll().stream().anyMatch(c -> c.getCpfCnpj().equals(cpf))) {
                continue;
            }
            Cliente cliente = new Cliente();
            cliente.setNome(nome);
            cliente.setCpfCnpj(cpf);
            cliente.setTelefone("(11) 91234-" + String.format("%04d", i));
            cliente.setEmail("cliente.pag" + i + "@demo.tektra.local");
            cliente.setCep("04547-130");
            cliente.setEndereco("Av. Brigadeiro Faria Lima");
            cliente.setNumero(String.valueOf(2000 + i));
            cliente.setBairro("Itaim Bibi");
            cliente.setCidade("São Paulo");
            cliente.setEstado("SP");
            cliente.setAtivo(true);
            clienteRepository.save(cliente);
        }
    }

    private void seedMarcas(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String nome = SEED_MARCA_PREFIX + String.format("%02d", i);
            if (marcaRepository.findAll().stream().anyMatch(m -> m.getNome().equals(nome))) {
                continue;
            }
            marcaRepository.save(new Marca(nome, true));
        }
    }

    private void seedModelos(Marca marca, int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String nome = "Seed Pag Modelo " + String.format("%02d", i);
            if (modeloRepository.findAll().stream().anyMatch(m -> m.getNome().equals(nome))) {
                continue;
            }
            modeloRepository.save(new Modelo(marca, nome, true));
        }
    }

    private void seedTiposAcessorio(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String nome = SEED_TIPO_PREFIX + String.format("%02d", i);
            if (tipoRepository.findAll().stream().anyMatch(t -> t.getNome().equals(nome))) {
                continue;
            }
            tipoRepository.save(new Tipo(nome, true));
        }
    }

    private void seedKits(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String nome = SEED_KIT_PREFIX + String.format("%02d", i);
            if (kitRepository.findAll().stream().anyMatch(k -> k.getNome().equals(nome))) {
                continue;
            }
            Kit kit = new Kit();
            kit.setNome(nome);
            kit.setDescricao("Kit de demonstração para teste de paginação " + i);
            kit.setAtivo(true);
            kitRepository.save(kit);
        }
    }

    private void seedRastreadoresGerais(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String id = "SEED-PAG-R-" + String.format("%03d", i);
            if (rastreadorRepository.existsById(id)) {
                continue;
            }
            Rastreador r = new Rastreador();
            r.setId(id);
            r.setMarca("Seed Marca");
            r.setModelo("Seed Modelo " + i);
            r.setDataEntrada(LocalDate.now().toString());
            r.setConfigurado(i % 2 == 0 ? "Sim" : "Não");
            r.setStatus(StatusRastreador.DISPONIVEL);
            rastreadorRepository.save(r);
        }
        if (!rastreadorRepository.existsById(DEMO_RASTREADOR_HIST)) {
            Rastreador hist = new Rastreador();
            hist.setId(DEMO_RASTREADOR_HIST);
            hist.setMarca("Seed Marca");
            hist.setModelo("Histórico Demo");
            hist.setDataEntrada(LocalDate.now().toString());
            hist.setConfigurado("Sim");
            hist.setStatus(StatusRastreador.EM_USO);
            rastreadorRepository.save(hist);
        }
    }

    private void seedChips(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String iccid = "SEEDPAG" + String.format("%015d", i);
            if (acessorioRepository.findAll().stream().anyMatch(a ->
                    a.getCategoria() == Categoria.CHIP && iccid.equals(a.getIccid()))) {
                continue;
            }
            Acessorio chip = new Acessorio();
            chip.setCategoria(Categoria.CHIP);
            chip.setOperadora(i % 2 == 0 ? "Vivo" : "Claro");
            chip.setIccid(iccid);
            chip.setNumeroTelefone("1199" + String.format("%07d", i));
            chip.setStatus(StatusAcessorio.EM_ESTOQUE);
            chip.setObservacao("Chip demo paginação " + i);
            acessorioRepository.save(chip);
        }
    }

    private void seedAcessoriosGenericos(Tipo tipo, int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String nome = "Acessório Seed Pag " + String.format("%02d", i);
            if (acessorioRepository.findAll().stream().anyMatch(a ->
                    a.getCategoria() == Categoria.GENERICO && nome.equals(a.getNome()))) {
                continue;
            }
            Acessorio a = new Acessorio();
            a.setCategoria(Categoria.GENERICO);
            a.setTipoAcessorio(tipo);
            a.setNome(nome);
            a.setIdentificador("ID-PAG-" + String.format("%04d", i));
            a.setMarca("Marca Demo");
            a.setModelo("Modelo " + i);
            a.setStatus(StatusAcessorio.EM_ESTOQUE);
            acessorioRepository.save(a);
        }
    }

    private void seedAcessoriosRastreadorHistorico(int alvo) {
        Rastreador rastreador = rastreadorRepository.findById(DEMO_RASTREADOR_HIST).orElseThrow();
        for (int i = 1; i <= alvo; i++) {
            String nome = "Acessório Hist " + String.format("%02d", i);
            if (acessorioRepository.findAll().stream().anyMatch(a ->
                    DEMO_RASTREADOR_HIST.equals(a.getRastreadorVinculado()) && nome.equals(a.getNome()))) {
                continue;
            }
            Acessorio a = new Acessorio();
            a.setCategoria(Categoria.GENERICO);
            a.setNome(nome);
            a.setIdentificador("HIST-" + String.format("%04d", i));
            a.setRastreadorVinculado(rastreador.getId());
            a.setStatus(StatusAcessorio.EM_USO);
            acessorioRepository.save(a);
        }
    }

    private void seedMovimentacoesGerais(int alvo, Instalador instalador) {
        long existentes = movimentacaoRepository.findAll().stream()
                .filter(m -> m.getObservacoes() != null && m.getObservacoes().startsWith("SEED-PAG-MOV-"))
                .count();
        for (int i = (int) existentes + 1; i <= alvo; i++) {
            String rastreadorId = "SEED-PAG-R-" + String.format("%03d", ((i - 1) % 27) + 1);
            Rastreador rastreador = rastreadorRepository.findById(rastreadorId).orElseThrow();
            Movimentacao m = movimentacaoBase(rastreador, instalador, "Cliente Seed Pag " + String.format("%02d", i));
            m.setObservacoes("SEED-PAG-MOV-" + String.format("%03d", i));
            m.setEvento(Evento.values()[i % Evento.values().length]);
            m.setDataOperacao(LocalDateTime.now().minusDays(i));
            movimentacaoRepository.save(m);
        }
    }

    private void seedMovimentacoesClienteDemo(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String rastreadorId = "SEED-PAG-CLI-" + String.format("%03d", i);
            if (!rastreadorRepository.existsById(rastreadorId)) {
                Rastreador r = new Rastreador();
                r.setId(rastreadorId);
                r.setMarca("Demo");
                r.setModelo("Contrato " + i);
                r.setDataEntrada(LocalDate.now().toString());
                r.setConfigurado("Sim");
                r.setStatus(StatusRastreador.EM_USO);
                rastreadorRepository.save(r);
            }
            Rastreador rastreador = rastreadorRepository.findById(rastreadorId).orElseThrow();
            String marker = "SEED-PAG-CLI-MOV-" + String.format("%03d", i);
            boolean exists = movimentacaoRepository.findAll().stream()
                    .anyMatch(m -> marker.equals(m.getObservacoes()));
            if (exists) {
                continue;
            }
            Movimentacao m = movimentacaoBase(rastreador, null, DEMO_CLIENTE);
            m.setObservacoes(marker);
            m.setTipoOperacao(TipoOperacao.COMODATO);
            m.setEvento(Evento.INSTALACAO);
            m.setVeiculo("Veículo Demo " + i);
            m.setPlaca("ABC" + String.format("%04d", i));
            m.setTipoContrato(TipoContrato.PADRAO);
            m.setDuracaoMeses(12);
            m.setDataInicioContrato(LocalDate.now().minusMonths(2));
            m.setDataFimContrato(LocalDate.now().plusMonths(10));
            m.setDataOperacao(LocalDateTime.now().minusDays(i));
            movimentacaoRepository.save(m);
        }
    }

    private void seedMovimentacoesInstaladorDemo(Instalador instalador, int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String marker = "SEED-PAG-INST-MOV-" + String.format("%03d", i);
            if (movimentacaoRepository.findAll().stream().anyMatch(m -> marker.equals(m.getObservacoes()))) {
                continue;
            }
            String rastreadorId = "SEED-PAG-R-" + String.format("%03d", ((i - 1) % 27) + 1);
            Rastreador rastreador = rastreadorRepository.findById(rastreadorId).orElseThrow();
            Movimentacao m = movimentacaoBase(rastreador, instalador, "Cliente Inst Demo " + i);
            m.setObservacoes(marker);
            m.setEvento(i % 4 == 0 ? Evento.MANUTENCAO : Evento.INSTALACAO);
            m.setDataOperacao(LocalDateTime.now().minusHours(i));
            movimentacaoRepository.save(m);
        }
    }

    private void seedMovimentacoesHistoricoRastreador(int alvo) {
        Rastreador rastreador = rastreadorRepository.findById(DEMO_RASTREADOR_HIST).orElseThrow();
        for (int i = 1; i <= alvo; i++) {
            String marker = "SEED-PAG-HIST-MOV-" + String.format("%03d", i);
            if (movimentacaoRepository.findAll().stream().anyMatch(m -> marker.equals(m.getObservacoes()))) {
                continue;
            }
            Movimentacao m = movimentacaoBase(rastreador, null, "Cliente Histórico " + i);
            m.setObservacoes(marker);
            m.setEvento(Evento.values()[(i - 1) % Evento.values().length]);
            m.setDataOperacao(LocalDateTime.now().minusDays(i * 2L));
            movimentacaoRepository.save(m);
        }
    }

    private Movimentacao movimentacaoBase(Rastreador rastreador, Instalador instalador, String cliente) {
        Movimentacao m = new Movimentacao();
        m.setRastreador(rastreador);
        m.setInstalador(instalador);
        m.setCliente(cliente);
        m.setTipoOperacao(TipoOperacao.COMODATO);
        m.setEvento(Evento.INSTALACAO);
        m.setResponsavel("admin");
        m.setVeiculo("Veículo Demo");
        m.setPlaca("DEM1A23");
        m.setDataOperacao(LocalDateTime.now());
        return m;
    }

    private void seedAlertas(int alvo) {
        long existentes = alertaRepository.findAll().stream()
                .filter(a -> a.getTitulo() != null && a.getTitulo().startsWith("Alerta Seed Pag "))
                .count();
        for (int i = (int) existentes + 1; i <= alvo; i++) {
            Alerta alerta = new Alerta();
            alerta.setPrioridade(i % 3 == 0 ? "Alta" : "Média");
            alerta.setTitulo("Alerta Seed Pag " + String.format("%02d", i));
            alerta.setSubtitulo("Demonstração de paginação na tela de alertas");
            alerta.setRastreador("SEED-PAG-R-" + String.format("%03d", ((i - 1) % 27) + 1));
            alerta.setVeiculo("Veículo " + i);
            alerta.setCliente("Cliente Seed Pag " + String.format("%02d", i));
            alerta.setTipo(i % 2 == 0 ? "Contrato" : "Equipamento");
            alerta.setData(LocalDateTime.now().minusHours(i));
            alerta.setStatus("Pendente");
            alertaRepository.save(alerta);
        }
    }

    private void seedOcorrenciasGerais(int alvo) {
        Status status = statusOcorrencia("EM_ANDAMENTO");
        com.tektra.Backend.domain.ocorrencia.Tipo tipo = tipoOcorrencia("EQUIPAMENTO_DANIFICADO");
        long existentes = ocorrenciaRepository.findAll().stream()
                .filter(o -> o.getVeiculoPlaca() != null && o.getVeiculoPlaca().startsWith("SEED"))
                .count();
        for (int i = (int) existentes + 1; i <= alvo; i++) {
            Ocorrencia o = new Ocorrencia();
            o.setVeiculoPlaca("SEED" + String.format("%04d", i));
            o.setData(LocalDate.now().minusDays(i));
            o.setResponsavel("admin");
            o.setInstalador("Instalador Seed Pag " + String.format("%02d", ((i - 1) % 24) + 2));
            o.setDescricao("Ocorrência demo paginação " + i);
            o.setStatus(status);
            o.setTipoOcorrencia(tipo);
            ocorrenciaRepository.save(o);
        }
    }

    private void seedOcorrenciasInstaladorDemo(int alvo) {
        Status status = statusOcorrencia("URGENTE");
        com.tektra.Backend.domain.ocorrencia.Tipo tipo = tipoOcorrencia("EQUIPAMENTO_NAO_DEVOLVIDO");
        for (int i = 1; i <= alvo; i++) {
            String placa = "DEMO" + String.format("%04d", i);
            if (ocorrenciaRepository.findAll().stream().anyMatch(o ->
                    placa.equals(o.getVeiculoPlaca()) && DEMO_INSTALADOR.equals(o.getInstalador()))) {
                continue;
            }
            Ocorrencia o = new Ocorrencia();
            o.setVeiculoPlaca(placa);
            o.setData(LocalDate.now().minusDays(i));
            o.setResponsavel("admin");
            o.setInstalador(DEMO_INSTALADOR);
            o.setDescricao("Ocorrência do instalador demo " + i);
            o.setStatus(status);
            o.setTipoOcorrencia(tipo);
            ocorrenciaRepository.save(o);
        }
    }

    private void seedPacotesCorreios(int alvo) {
        for (int i = 1; i <= alvo; i++) {
            String codigo = "SE" + String.format("%09d", i) + "BR";
            if (pacoteRastreioRepository.findAll().stream().anyMatch(p -> codigo.equals(p.getCodigo()))) {
                continue;
            }
            PacoteRastreio pacote = new PacoteRastreio();
            pacote.setCodigo(codigo);
            pacote.setEquipamento("Rastreador Seed " + i);
            pacote.setDestinatario("Destinatário Demo " + i);
            pacote.setDataEnvio(LocalDate.now().minusDays(i));
            pacote.setDetalhes("Pacote demo para teste de paginação");
            pacote.setCreatedAt(LocalDateTime.now().minusDays(i));
            pacoteRastreioRepository.save(pacote);
        }
    }

    private Status statusOcorrencia(String nome) {
        Optional<Status> found = statusRepository.findByNome(nome);
        return found.orElseGet(() -> statusRepository.save(statusNovo(nome)));
    }

    private com.tektra.Backend.domain.ocorrencia.Tipo tipoOcorrencia(String nome) {
        return tipoOcorrenciaRepository.findByNome(nome).orElseThrow();
    }

    private Status statusNovo(String nome) {
        Status s = new Status();
        s.setNome(nome);
        return s;
    }
}
