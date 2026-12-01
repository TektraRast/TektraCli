package com.tektra.Backend.infra.seed;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.Categoria;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;
import com.tektra.Backend.domain.agendamento.Agendamento;
import com.tektra.Backend.domain.agendamento.StatusAgendamento;
import com.tektra.Backend.domain.agendamento.TipoAgendamento;
import com.tektra.Backend.domain.alerta.Alerta;
import com.tektra.Backend.domain.chat.ChatMessage;
import com.tektra.Backend.domain.chat.ChatMessageRole;
import com.tektra.Backend.domain.chat.ChatSession;
import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.domain.correios.PacoteRastreio;
import com.tektra.Backend.domain.equipamento.Marca;
import com.tektra.Backend.domain.equipamento.Modelo;
import com.tektra.Backend.domain.equipamento.Tipo;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.domain.equipamento.kit.KitItem;
import com.tektra.Backend.domain.equipamento.kit.KitTipoItem;
import com.tektra.Backend.domain.instalador.Instalador;
import com.tektra.Backend.domain.movimentacao.EstadoEquipamentoRetirada;
import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.movimentacao.TipoContrato;
import com.tektra.Backend.domain.movimentacao.TipoOperacao;
import com.tektra.Backend.domain.ocorrencia.Ocorrencia;
import com.tektra.Backend.domain.ocorrencia.Status;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.domain.user.ScreenPermission;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import jakarta.persistence.EntityManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;

/**
 * Massa local de demonstração. Não roda no boot normal.
 * Liga só com SEED_DEMO=true ou --tektra.seed.demo.enabled=true.
 * Idempotente por chave natural (login, cpf/cnpj, id, código). Só reescreve a senha
 * do administrador demo. Funcionários e demais usuários já existentes ficam intactos.
 */
@Component
@Order(100)
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    static final String LOGIN_ADMIN = "demo.admin@tektra.local";
    static final String SENHA_DEMO = "Tektra@2026";

    private static final DateTimeFormatter DATA_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final int[] PESOS_CNPJ_1 = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    private static final int[] PESOS_CNPJ_2 = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    private static final int CLIENTES = 90;
    private static final int INSTALADORES = 28;
    private static final int RASTREADORES = 160;
    private static final int MARCAS = 24;
    private static final int TIPOS = 18;
    private static final int CHIPS = 45;
    private static final int ACESSORIOS = 45;
    private static final int KITS = 18;
    private static final int MOVIMENTOS = 164;
    private static final int AGENDAMENTOS = 42;
    private static final int OCORRENCIAS = 42;
    private static final int ALERTAS = 42;
    private static final int PACOTES = 28;

    private static final String[] NOMES = {
            "Camila", "Rafael", "Juliana", "Marcos", "Fernanda", "Lucas", "Patrícia", "André",
            "Beatriz", "Thiago", "Aline", "Gustavo", "Renata", "Felipe", "Larissa", "Rodrigo",
            "Vanessa", "Eduardo", "Priscila", "Leandro", "Tatiane", "Bruno", "Carla", "Diego",
            "Elisa", "Fábio", "Gisele", "Heitor", "Irene", "João", "Karina", "Leonardo",
            "Mariana", "Nelson", "Olívia", "Paulo", "Queila", "Ricardo", "Sabrina", "Tiago"
    };
    private static final String[] SOBRENOMES = {
            "Almeida", "Barbosa", "Cardoso", "Dias", "Esteves", "Ferreira", "Gomes", "Henriques",
            "Ibrahim", "Jesus", "Klein", "Lopes", "Martins", "Nogueira", "Oliveira", "Pereira",
            "Queiroz", "Ribeiro", "Silva", "Teixeira", "Uchoa", "Vieira", "Wagner", "Xavier",
            "Yamamoto", "Zanetti"
    };
    private static final String[] FANTASIAS = {
            "Padaria", "Transportes", "Oficina", "Mercado", "Logística", "Distribuidora",
            "Frota", "Mecânica", "Autopeças", "Mudanças", "Cooperativa", "Atacado"
    };
    private static final String[] MARCA_NOMES = {
            "ViaRastro", "OrbeTrack", "Lume GPS", "Trilha Firme", "Atlas Localiza", "Ponto Certo",
            "Rota Viva", "Guardião Frota", "Norte Sinal", "EcoTrack", "Maré Log", "Sinal Norte",
            "Cerro GPS", "Vértice Rastro", "Bruma Track", "Campo Livre", "Estação Móvel", "Linha Dura",
            "Olho de Rota", "Pampa Sinal", "Serra Fina", "Vale Rastreio", "Porto Fixo", "Cerrado Link"
    };
    private static final String[] TIPO_NOMES = {
            "Sirene", "Relé de bloqueio", "Botão de pânico", "Sensor de porta", "Sensor de baú",
            "Leitor RFID", "Câmera veicular", "Antena externa", "Bateria reserva", "Chicote",
            "Suporte magnético", "Sensor de temperatura", "Identificador de motorista", "Teclado",
            "Microfone de cabine", "Sensor de ignição", "Leitor de iButton", "Sirene de ré"
    };
    private static final String[] VEICULOS = {
            "Fiat Strada Freedom", "Volkswagen Saveiro Robust", "Chevrolet S10 LT", "Toyota Hilux SR",
            "Ford Ranger XLS", "Renault Master", "Mercedes-Benz Sprinter", "Hyundai HR",
            "Fiat Toro Freedom", "Jeep Compass Longitude", "Volkswagen Gol", "Chevrolet Onix",
            "Toyota Corolla", "Honda Civic", "Fiat Fiorino", "Iveco Daily", "Volkswagen Delivery", "RAM 2500"
    };
    private static final String[] OPERADORAS = {"Vivo", "Claro", "TIM", "Algar"};
    private static final String[] ALERTA_TIPOS = {
            "Aluguel", "Operacional", "Manutenção", "Instalação", "Retirada",
            "Estoque", "Pacote", "Contrato", "Equipamento"
    };
    private static final String[] ALERTA_PRIORIDADES = {"Crítico", "Atenção", "Informativo"};
    private static final String[] STATUS_OCORRENCIA = {"EM_ANDAMENTO", "RESOLVIDO", "URGENTE"};
    private static final String[] TIPOS_OCORRENCIA = {"EQUIPAMENTO_DANIFICADO", "EQUIPAMENTO_NAO_DEVOLVIDO"};
    private static final EnderecoDemo[] ENDERECOS = {
            new EnderecoDemo("01310-100", "Avenida Paulista", "Bela Vista", "São Paulo", "SP"),
            new EnderecoDemo("22041-080", "Avenida Atlântica", "Copacabana", "Rio de Janeiro", "RJ"),
            new EnderecoDemo("30130-010", "Avenida Afonso Pena", "Centro", "Belo Horizonte", "MG"),
            new EnderecoDemo("80010-000", "Rua XV de Novembro", "Centro", "Curitiba", "PR"),
            new EnderecoDemo("90010-150", "Rua dos Andradas", "Centro Histórico", "Porto Alegre", "RS"),
            new EnderecoDemo("40020-000", "Avenida Sete de Setembro", "Centro", "Salvador", "BA"),
            new EnderecoDemo("50030-230", "Avenida Conde da Boa Vista", "Boa Vista", "Recife", "PE"),
            new EnderecoDemo("60160-230", "Avenida Beira Mar", "Meireles", "Fortaleza", "CE"),
            new EnderecoDemo("70040-020", "Esplanada dos Ministérios", "Zona Cívico-Administrativa", "Brasília", "DF"),
            new EnderecoDemo("13010-000", "Rua Barão de Jaguara", "Centro", "Campinas", "SP"),
            new EnderecoDemo("88010-000", "Rua Felipe Schmidt", "Centro", "Florianópolis", "SC"),
            new EnderecoDemo("69010-060", "Avenida Eduardo Ribeiro", "Centro", "Manaus", "AM")
    };
    private static final int[] DDDS = {11, 21, 31, 41, 51, 61, 71, 81, 85, 92, 47, 62};

    private final EntityManager entityManager;
    private final PasswordEncoder passwordEncoder;
    private final TransactionTemplate transactionTemplate;

    @Value("${tektra.seed.demo.enabled:false}")
    private boolean enabled;

    public DemoDataSeeder(
            EntityManager entityManager,
            PasswordEncoder passwordEncoder,
            PlatformTransactionManager transactionManager
    ) {
        this.entityManager = entityManager;
        this.passwordEncoder = passwordEncoder;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.transactionTemplate.setTimeout(180);
    }

    @Override
    public void run(String... args) {
        if (!enabled) {
            return;
        }
        validarGeradorDocumento();
        log.info("Iniciando seed de demonstração local. A senha não é registrada no log.");
        String hash = passwordEncoder.encode(SENHA_DEMO);
        int[] criados = {0};
        etapa("usuarios", () -> criados[0] += seedUsuarios(hash));
        etapa("catalogo", () -> criados[0] += seedCatalogo());
        etapa("instaladores", () -> criados[0] += seedInstaladores());
        etapa("clientes", () -> criados[0] += seedClientes());
        etapa("rastreadores", () -> criados[0] += seedRastreadores());
        etapa("acessorios", () -> criados[0] += seedAcessorios());
        etapa("kits", () -> criados[0] += seedKits());
        etapa("movimentacoes", () -> criados[0] += seedMovimentacoes());
        etapa("agendamentos", () -> criados[0] += seedAgendamentos());
        etapa("ocorrencias", () -> criados[0] += seedOcorrencias());
        etapa("alertas", () -> criados[0] += seedAlertas());
        etapa("pacotes", () -> criados[0] += seedPacotes());
        etapa("chat", () -> criados[0] += seedChat());
        String[] resumo = {""};
        etapa("resumo", () -> resumo[0] = resumoPresentes());
        log.info("DEMO_SEED_RESUMO criadosNestaExecucao={} {}", criados[0], resumo[0]);
        log.info("Seed de demonstração concluído.");
    }

    private void etapa(String nome, Runnable trabalho) {
        try {
            inTx(trabalho);
        } catch (RuntimeException ex) {
            String msg = ex.getMessage() == null ? ex.getClass().getSimpleName() : ex.getMessage();
            if (msg.length() > 240) {
                msg = msg.substring(0, 240);
            }
            log.error("DEMO_SEED_FALHA etapa={} {}", nome, msg);
        }
    }

    private void inTx(Runnable work) {
        transactionTemplate.executeWithoutResult(status -> work.run());
    }

    private int seedUsuarios(String hash) {
        int criados = 0;
        User admin = buscarUsuario(LOGIN_ADMIN);
        if (admin == null) {
            admin = new User(LOGIN_ADMIN, "Helena Duarte", hash, UserRole.ADMIN, telefone(1));
            admin.setScreenPermissions(new HashSet<>(ScreenPermission.allKeys()));
            entityManager.persist(admin);
            criados++;
        } else {
            admin.setName("Helena Duarte");
            admin.setRole(UserRole.ADMIN);
            admin.setTelefone(telefone(1));
            admin.setPassword(hash);
            if (admin.getScreenPermissions() == null) {
                admin.setScreenPermissions(new HashSet<>());
            }
            admin.getScreenPermissions().clear();
            admin.getScreenPermissions().addAll(ScreenPermission.allKeys());
        }

        for (FuncionarioDemo funcionario : funcionarios()) {
            if (buscarUsuario(funcionario.login()) != null) {
                continue;
            }
            User user = new User(
                    funcionario.login(),
                    funcionario.nome(),
                    hash,
                    UserRole.USER,
                    funcionario.telefone()
            );
            user.setScreenPermissions(new HashSet<>(funcionario.telas()));
            entityManager.persist(user);
            criados++;
        }
        return criados;
    }

    private int seedCatalogo() {
        int criados = 0;
        for (int i = 1; i <= MARCAS; i++) {
            String nome = "DEMO " + MARCA_NOMES[i - 1];
            Marca marca = buscarUm("SELECT m FROM Marca m WHERE m.nome = :nome", "nome", nome, Marca.class);
            if (marca == null) {
                marca = new Marca(nome, i % 8 != 0);
                entityManager.persist(marca);
                criados++;
            }
            for (int m = 1; m <= 3; m++) {
                String modeloNome = String.format("DEMO %s-%02d%d", sigla(MARCA_NOMES[i - 1]), i, m);
                if (existe("SELECT x.id FROM Modelo x WHERE x.nome = :nome", "nome", modeloNome)) {
                    continue;
                }
                entityManager.persist(new Modelo(marca, modeloNome, m != 3 || i % 5 != 0));
                criados++;
            }
        }
        for (int i = 1; i <= TIPOS; i++) {
            String nome = "DEMO " + TIPO_NOMES[i - 1];
            if (existe("SELECT t.id FROM Tipo t WHERE t.nome = :nome", "nome", nome)) {
                continue;
            }
            entityManager.persist(new Tipo(nome, i % 9 != 0));
            criados++;
        }
        return criados;
    }

    private int seedInstaladores() {
        int criados = 0;
        for (int i = 1; i <= INSTALADORES; i++) {
            String email = emailInstalador(i);
            if (existe("SELECT i.id FROM Instalador i WHERE i.email = :email", "email", email)) {
                continue;
            }
            EnderecoDemo endereco = ENDERECOS[(i - 1) % ENDERECOS.length];
            Instalador inst = new Instalador();
            inst.setNomeCompleto(nomePessoa(200 + i));
            inst.setTelefone(telefone(200 + i));
            inst.setEmail(email);
            inst.setCep(endereco.cep());
            inst.setEndereco(endereco.logradouro());
            inst.setNumero(String.valueOf(40 + i));
            inst.setComplemento(i % 4 == 0 ? "Sala " + i : null);
            inst.setBairro(endereco.bairro());
            inst.setCidade(endereco.cidade());
            inst.setEstado(endereco.uf());
            inst.setValorInstalacao(new BigDecimal(120 + (i * 15)));
            inst.setValorManutencao(new BigDecimal(55 + (i * 7)));
            inst.setValorRetirada(new BigDecimal(80 + (i * 9)));
            inst.setObservacoes("Instalador fictício da demonstração local.");
            inst.setAtivo(i % 9 != 0);
            entityManager.persist(inst);
            criados++;
        }
        return criados;
    }

    private int seedClientes() {
        int criados = 0;
        for (int i = 1; i <= CLIENTES; i++) {
            String documento = documentoCliente(i);
            if (existe("SELECT c.id FROM Cliente c WHERE c.cpfCnpj = :doc", "doc", documento)) {
                continue;
            }
            EnderecoDemo endereco = ENDERECOS[(i - 1) % ENDERECOS.length];
            boolean empresa = i % 5 == 0;
            Cliente cliente = new Cliente();
            cliente.setNome(empresa ? nomeEmpresa(i) : nomePessoa(i));
            cliente.setCpfCnpj(documento);
            cliente.setTelefone(telefone(400 + i));
            cliente.setEmail(emailCliente(i));
            cliente.setCep(endereco.cep());
            cliente.setEndereco(endereco.logradouro());
            cliente.setNumero(String.valueOf(100 + (i % 900)));
            cliente.setComplemento(i % 6 == 0 ? "Apto " + (10 + i) : null);
            cliente.setBairro(endereco.bairro());
            cliente.setCidade(endereco.cidade());
            cliente.setEstado(endereco.uf());
            cliente.setAtivo(i % 8 != 0);
            entityManager.persist(cliente);
            criados++;
        }
        return criados;
    }

    private int seedRastreadores() {
        int criados = 0;
        for (int i = 1; i <= RASTREADORES; i++) {
            String id = idRastreador(i);
            if (entityManager.find(Rastreador.class, id) != null) {
                continue;
            }
            int marcaIdx = (i - 1) % MARCAS;
            Rastreador rastreador = new Rastreador();
            rastreador.setId(id);
            rastreador.setMarca("DEMO " + MARCA_NOMES[marcaIdx]);
            rastreador.setModelo(String.format("DEMO %s-%02d%d", sigla(MARCA_NOMES[marcaIdx]), marcaIdx + 1, (i % 3) + 1));
            rastreador.setDataEntrada(LocalDate.now().minusDays(20L + (i % 400)).format(DATA_BR));
            rastreador.setConfigurado(i % 3 == 0 ? "Não" : "Sim");
            rastreador.setObservacao("DEMO equipamento fictício para demonstração local.");
            rastreador.setStatus(statusRastreador(i));
            rastreador.setUpdatedBy(LOGIN_ADMIN);
            entityManager.persist(rastreador);
            criados++;
        }
        return criados;
    }

    private int seedAcessorios() {
        int criados = 0;
        List<Tipo> tipos = entityManager.createQuery(
                "SELECT t FROM Tipo t WHERE t.nome LIKE 'DEMO %' ORDER BY t.nome", Tipo.class
        ).getResultList();
        List<Marca> marcas = entityManager.createQuery(
                "SELECT m FROM Marca m WHERE m.nome LIKE 'DEMO %' ORDER BY m.nome", Marca.class
        ).getResultList();
        for (int i = 1; i <= CHIPS; i++) {
            String iccid = String.format("89553488%012d", i);
            if (existe("SELECT a.id FROM Acessorio a WHERE a.iccid = :iccid", "iccid", iccid)) {
                continue;
            }
            Acessorio chip = new Acessorio();
            chip.setCategoria(Categoria.CHIP);
            chip.setOperadora(OPERADORAS[(i - 1) % OPERADORAS.length]);
            chip.setIccid(iccid);
            chip.setNumeroTelefone(telefone(700 + i));
            chip.setStatus(i % 4 == 0 ? StatusAcessorio.EM_USO : StatusAcessorio.EM_ESTOQUE);
            if (chip.getStatus() == StatusAcessorio.EM_USO) {
                chip.setRastreadorVinculado(idRastreador(40 + (i % 50) + 1));
            }
            chip.setObservacao("DEMO-CHIP " + String.format("%03d", i));
            chip.setUpdatedBy(LOGIN_ADMIN);
            entityManager.persist(chip);
            criados++;
        }
        for (int i = 1; i <= ACESSORIOS; i++) {
            String identificador = String.format("DEMO-GEN-%04d", i);
            if (existe("SELECT a.id FROM Acessorio a WHERE a.identificador = :id", "id", identificador)) {
                continue;
            }
            Tipo tipo = tipos.isEmpty() ? null : tipos.get((i - 1) % tipos.size());
            Marca marca = marcas.isEmpty() ? null : marcas.get((i - 1) % marcas.size());
            Acessorio acessorio = new Acessorio();
            acessorio.setCategoria(Categoria.GENERICO);
            acessorio.setTipoAcessorio(tipo);
            acessorio.setNome("DEMO " + (tipo == null ? "Acessório" : tipo.getNome().replace("DEMO ", "")) + " " + i);
            acessorio.setIdentificador(identificador);
            acessorio.setMarca(marca == null ? "DEMO" : marca.getNome());
            acessorio.setModelo("DEMO AC-" + String.format("%03d", i));
            acessorio.setCatalogoMarca(marca);
            acessorio.setTipoDetalhe(tipo == null ? null : tipo.getNome());
            acessorio.setStatus(i % 5 == 0 ? StatusAcessorio.EM_USO : StatusAcessorio.EM_ESTOQUE);
            if (acessorio.getStatus() == StatusAcessorio.EM_USO) {
                acessorio.setRastreadorVinculado(idRastreador(41 + ((i - 1) % 50)));
            }
            acessorio.setObservacao("Acessório fictício da demonstração local.");
            acessorio.setUpdatedBy(LOGIN_ADMIN);
            entityManager.persist(acessorio);
            criados++;
        }
        return criados;
    }

    private int seedKits() {
        int criados = 0;
        List<Long> acessorioIds = entityManager.createQuery(
                "SELECT a.id FROM Acessorio a WHERE a.identificador LIKE 'DEMO-GEN-%' ORDER BY a.identificador",
                Long.class
        ).getResultList();
        for (int i = 1; i <= KITS; i++) {
            String nome = String.format("DEMO Kit %s %02d", i % 3 == 0 ? "Frota" : i % 3 == 1 ? "Urbano" : "Carga", i);
            Kit kit = buscarUm("SELECT k FROM Kit k WHERE k.nome = :nome", "nome", nome, Kit.class);
            if (kit != null) {
                continue;
            }
            kit = new Kit();
            kit.setNome(nome);
            kit.setDescricao("Kit fictício para demonstração de instalação " + i);
            kit.setAtivo(i % 7 != 0);
            entityManager.persist(kit);
            entityManager.flush();
            criados++;

            String rastreadorId = idRastreador(((i - 1) % 40) + 1);
            criados += persistirItem(kit, KitTipoItem.RASTREADOR, rastreadorId, "Rastreador " + rastreadorId);
            if (!acessorioIds.isEmpty()) {
                Long primeiro = acessorioIds.get((i - 1) % acessorioIds.size());
                Long segundo = acessorioIds.get(i % acessorioIds.size());
                criados += persistirItem(kit, KitTipoItem.ACESSORIO, String.valueOf(primeiro), "Acessório #" + primeiro);
                if (!segundo.equals(primeiro)) {
                    criados += persistirItem(kit, KitTipoItem.ACESSORIO, String.valueOf(segundo), "Acessório #" + segundo);
                }
            }
        }
        return criados;
    }

    private int persistirItem(Kit kit, KitTipoItem tipo, String referencia, String nome) {
        if (existeItem(kit.getId(), referencia)) {
            return 0;
        }
        KitItem item = new KitItem();
        item.setKit(kit);
        item.setTipoItem(tipo);
        item.setReferenciaId(referencia);
        item.setNomeExibicao(nome);
        entityManager.persist(item);
        return 1;
    }

    private int seedMovimentacoes() {
        int criados = 0;
        List<Instalador> instaladores = entityManager.createQuery(
                "SELECT i FROM Instalador i WHERE i.email LIKE 'demo.inst%@tektra.local' ORDER BY i.email",
                Instalador.class
        ).getResultList();
        List<Kit> kits = entityManager.createQuery(
                "SELECT k FROM Kit k WHERE k.nome LIKE 'DEMO Kit %' ORDER BY k.nome",
                Kit.class
        ).getResultList();
        for (int i = 1; i <= MOVIMENTOS; i++) {
            String marker = String.format("DEMO-MOV-%03d", i);
            if (existe("SELECT m.id FROM Movimentacao m WHERE m.observacoes = :obs", "obs", marker)) {
                continue;
            }
            PlanoMovimento plano = planoMovimento(i);
            Rastreador rastreador = entityManager.find(Rastreador.class, idRastreador(plano.rastreador()));
            if (rastreador == null) {
                continue;
            }
            Movimentacao mov = new Movimentacao();
            mov.setRastreador(rastreador);
            mov.setTipoOperacao(plano.operacao());
            mov.setEvento(plano.evento());
            mov.setCliente(nomeCliente(plano.cliente()));
            mov.setVeiculo(VEICULOS[(i - 1) % VEICULOS.length]);
            mov.setPlaca(placa(i));
            if (!instaladores.isEmpty()) {
                mov.setInstalador(instaladores.get((i - 1) % instaladores.size()));
            }
            if (!kits.isEmpty() && plano.evento() == Evento.INSTALACAO && i % 4 == 0) {
                mov.setKit(kits.get((i - 1) % kits.size()));
            }
            mov.setResponsavel(LOGIN_ADMIN);
            mov.setObservacoes(marker);
            mov.setDataOperacao(LocalDateTime.now().minusDays(plano.diasAtras()).minusHours(i % 10));
            if (plano.operacao() == TipoOperacao.COMODATO && plano.evento() != Evento.RETIRADA) {
                mov.setTipoContrato(plano.contrato());
                mov.setDuracaoMeses(plano.contrato() == TipoContrato.PADRAO ? 12 : 6);
                LocalDate inicio = LocalDate.now().minusDays(plano.diasAtras());
                mov.setDataInicioContrato(inicio);
                mov.setDataFimContrato(plano.fimContrato());
            }
            if (plano.evento() == Evento.RETIRADA) {
                mov.setEquipamentoRecuperado(plano.recuperado());
                mov.setEstadoEquipamento(plano.estado().name());
                mov.setAcessoriosDevolvidos(plano.recuperado() ? "Sirene e relé devolvidos" : "Acessórios não localizados");
            }
            boolean pago = i % 3 != 0;
            mov.setPagamentoInstaladorRealizado(pago);
            if (pago) {
                mov.setPagamentoInstaladorEm(mov.getDataOperacao().plusDays(3));
                mov.setPagamentoInstaladorPor(LOGIN_ADMIN);
            }
            entityManager.persist(mov);
            criados++;
        }
        return criados;
    }

    private int seedAgendamentos() {
        int criados = 0;
        User admin = buscarUsuario(LOGIN_ADMIN);
        if (admin == null) {
            return 0;
        }
        List<Instalador> instaladores = entityManager.createQuery(
                "SELECT i FROM Instalador i WHERE i.email LIKE 'demo.inst%@tektra.local' ORDER BY i.email",
                Instalador.class
        ).getResultList();
        List<Acessorio> acessorios = entityManager.createQuery(
                "SELECT a FROM Acessorio a WHERE a.identificador LIKE 'DEMO-GEN-%' ORDER BY a.identificador",
                Acessorio.class
        ).getResultList();
        List<Kit> kits = entityManager.createQuery(
                "SELECT k FROM Kit k WHERE k.nome LIKE 'DEMO Kit %' ORDER BY k.nome",
                Kit.class
        ).getResultList();
        if (instaladores.isEmpty()) {
            return 0;
        }
        TipoAgendamento[] tipos = TipoAgendamento.values();
        for (int i = 1; i <= AGENDAMENTOS; i++) {
            String marker = String.format("DEMO-AG-%03d", i);
            if (existe("SELECT a.id FROM Agendamento a WHERE a.observacoes = :obs", "obs", marker)) {
                continue;
            }
            boolean futuro = i % 2 == 0;
            Agendamento ag = new Agendamento();
            ag.setInstalador(instaladores.get((i - 1) % instaladores.size()));
            ag.setUser(admin);
            ag.setCliente(nomeCliente(((i - 1) % CLIENTES) + 1));
            ag.setTipoAgendamento(tipos[(i - 1) % tipos.length]);
            ag.setDataAgendamento(futuro ? LocalDate.now().plusDays(1L + (i % 20)) : LocalDate.now().minusDays(1L + (i % 25)));
            ag.setHorarioInicio(LocalTime.of(8 + (i % 8), (i % 2) * 30));
            ag.setObservacoes(marker + " — agendamento fictício");
            if (futuro) {
                ag.setStatus(i % 11 == 0 ? StatusAgendamento.CANCELADO : StatusAgendamento.AGENDADO);
            } else if (i % 7 == 0) {
                ag.setStatus(StatusAgendamento.AGENDADO);
            } else if (i % 5 == 0) {
                ag.setStatus(StatusAgendamento.CANCELADO);
            } else {
                ag.setStatus(StatusAgendamento.CONCLUIDO);
            }
            int modoEquipamento = i % 3;
            if (modoEquipamento == 0 && !kits.isEmpty()) {
                ag.setKit(kits.get((i - 1) % kits.size()));
                ag.setRastreador(entityManager.find(Rastreador.class, idRastreador(1 + ((i - 1) % 40))));
                if (!acessorios.isEmpty()) {
                    ag.getAcessoriosKit().add(acessorios.get((i - 1) % acessorios.size()));
                    if (acessorios.size() > 1) {
                        ag.getAcessoriosKit().add(acessorios.get(i % acessorios.size()));
                    }
                }
            } else if (modoEquipamento == 1 && !acessorios.isEmpty()) {
                ag.setAcessorio(acessorios.get((i - 1) % acessorios.size()));
            } else if (ag.getTipoAgendamento() == TipoAgendamento.RETIRADA) {
                ag.setRastreador(entityManager.find(Rastreador.class, idRastreador(41 + ((i - 1) % 50))));
            } else {
                ag.setRastreador(entityManager.find(Rastreador.class, idRastreador(1 + ((i - 1) % 40))));
            }
            entityManager.persist(ag);
            criados++;
        }
        return criados;
    }

    private int seedOcorrencias() {
        int criados = 0;
        for (int i = 1; i <= OCORRENCIAS; i++) {
            String descricao = String.format("DEMO-OC-%03d ocorrência fictícia de demonstração", i);
            if (existe("SELECT o.id FROM Ocorrencia o WHERE o.descricao = :desc", "desc", descricao)) {
                continue;
            }
            String statusNome = STATUS_OCORRENCIA[(i - 1) % STATUS_OCORRENCIA.length];
            String tipoNome = TIPOS_OCORRENCIA[(i - 1) % TIPOS_OCORRENCIA.length];
            Status status = buscarUm("SELECT s FROM Status s WHERE s.nome = :nome", "nome", statusNome, Status.class);
            com.tektra.Backend.domain.ocorrencia.Tipo tipo = buscarUm(
                    "SELECT t FROM TipoOcorrencia t WHERE t.nome = :nome", "nome", tipoNome,
                    com.tektra.Backend.domain.ocorrencia.Tipo.class
            );
            if (status == null || tipo == null) {
                throw new IllegalStateException("Status ou tipo de ocorrência ausente no banco: " + statusNome + " / " + tipoNome);
            }
            Ocorrencia ocorrencia = new Ocorrencia();
            ocorrencia.setVeiculoPlaca(placa(300 + i));
            int dias = "EM_ANDAMENTO".equals(statusNome) ? 1 + (i % 8) : 3 + (i % 40);
            ocorrencia.setData(LocalDate.now().minusDays(dias));
            ocorrencia.setResponsavel(LOGIN_ADMIN);
            ocorrencia.setInstalador(nomePessoa(200 + ((i - 1) % INSTALADORES) + 1));
            ocorrencia.setDescricao(descricao);
            ocorrencia.setStatus(status);
            ocorrencia.setTipoOcorrencia(tipo);
            ocorrencia.setRastreadorId(idRastreador(41 + ((i - 1) % 80)));
            ocorrencia.setEquipamentoRecuperado("RESOLVIDO".equals(statusNome) ? i % 2 == 0 : null);
            entityManager.persist(ocorrencia);
            criados++;
        }
        return criados;
    }

    private int seedAlertas() {
        int criados = 0;
        for (int i = 1; i <= ALERTAS; i++) {
            String titulo = String.format("DEMO-AL-%02d %s", i, ALERTA_TIPOS[(i - 1) % ALERTA_TIPOS.length]);
            if (existe("SELECT a.id FROM alertas a WHERE a.titulo = :titulo", "titulo", titulo)) {
                continue;
            }
            Alerta alerta = new Alerta();
            alerta.setPrioridade(ALERTA_PRIORIDADES[(i - 1) % ALERTA_PRIORIDADES.length]);
            alerta.setTitulo(titulo);
            alerta.setSubtitulo("Alerta fictício para a tela de demonstração.");
            alerta.setRastreador(idRastreador(1 + ((i - 1) % RASTREADORES)));
            alerta.setVeiculo(VEICULOS[(i - 1) % VEICULOS.length] + "\n" + placa(400 + i));
            alerta.setCliente(nomeCliente(1 + ((i - 1) % CLIENTES)));
            alerta.setTipo(ALERTA_TIPOS[(i - 1) % ALERTA_TIPOS.length]);
            alerta.setData(LocalDateTime.now().minusHours(i));
            alerta.setStatus(i % 4 == 0 ? "Lido" : "Novo");
            entityManager.persist(alerta);
            criados++;
        }
        return criados;
    }

    private int seedPacotes() {
        int criados = 0;
        for (int i = 1; i <= PACOTES; i++) {
            String codigo = String.format("DM%09dBR", 880000000 + i);
            if (existe("SELECT p.id FROM PacoteRastreio p WHERE UPPER(p.codigo) = :codigo", "codigo", codigo)) {
                continue;
            }
            PacoteRastreio pacote = new PacoteRastreio();
            pacote.setCodigo(codigo);
            pacote.setEquipamento(idRastreador(1 + ((i - 1) % 40)) + " / DEMO acessório");
            pacote.setDestinatario(nomeCliente(1 + ((i - 1) % CLIENTES)));
            pacote.setDataEnvio(LocalDate.now().minusDays(i));
            pacote.setDetalhes("DEMO-PACOTE encomenda fictícia. O código segue o formato de rastreio BR e não precisa existir na transportadora.");
            pacote.setCreatedAt(LocalDateTime.now().minusDays(i));
            entityManager.persist(pacote);
            criados++;
        }
        return criados;
    }

    private int seedChat() {
        int criados = 0;
        User admin = buscarUsuario(LOGIN_ADMIN);
        User gisele = buscarUsuario("demo.gisele.pires@tektra.local");
        criados += criarConversa(admin, "DEMO Chat Frota da padaria", new String[]{
                "Quantos rastreadores da demonstração estão em uso?",
                "Na base de demonstração há dezenas de equipamentos em uso, além de unidades em estoque, manutenção e contrato vencido. Posso detalhar uma placa se você informar o código DEMO-R.",
                "E o contrato da Hilux, está perto de vencer?",
                "Alguns comodatos fictícios vencem nos próximos dias e outros já estão com status de contrato vencido. A renovação padrão de 12 meses é automática; a customizada fica para acerto manual."
        });
        criados += criarConversa(admin, "DEMO Chat Retirada sem devolução", new String[]{
                "Como registro uma retirada em que o cliente não devolveu o equipamento?",
                "Na movimentação, use o evento Retirada, marque o equipamento como não recuperado e o estado. Isso alimenta a ocorrência de equipamento não devolvido.",
                "O instalador já foi pago nesse caso?",
                "Parte dos lançamentos fictícios está com pagamento do instalador confirmado e parte ainda em aberto, para você testar os dois filtros."
        });
        if (gisele != null) {
            criados += criarConversa(gisele, "DEMO Chat Pacotes de correio", new String[]{
                    "Os códigos DM da tela de correios são reais?",
                    "Não. São códigos no formato de rastreio brasileiro, só para preencher a lista. A consulta na transportadora pode não achar o objeto.",
                    "Consigo filtrar por destinatário?",
                    "Sim. Cada pacote de demonstração está ligado a um cliente fictício da base."
            });
        }
        return criados;
    }

    private int criarConversa(User user, String titulo, String[] falas) {
        if (user == null) {
            return 0;
        }
        if (existe("SELECT s.id FROM ChatSession s WHERE s.title = :titulo AND s.user = :user", "titulo", titulo, "user", user)) {
            return 0;
        }
        ChatSession session = new ChatSession();
        session.setUser(user);
        session.setTitle(titulo);
        session.setMemorySummary("Conversa fictícia de demonstração, sem chamada à OpenAI.");
        session.setMessageCount(falas.length);
        session.setTotalTokensApprox(0);
        entityManager.persist(session);
        entityManager.flush();
        int criados = 1;
        for (int i = 0; i < falas.length; i++) {
            ChatMessage message = new ChatMessage();
            message.setSessionId(session.getId());
            message.setRole(i % 2 == 0 ? ChatMessageRole.USER : ChatMessageRole.ASSISTANT);
            message.setContent(falas[i]);
            entityManager.persist(message);
            criados++;
        }
        return criados;
    }

    private String resumoPresentes() {
        long usuarios = contar("SELECT COUNT(u) FROM users u WHERE u.login LIKE 'demo.%@tektra.local'");
        long clientes = contar("SELECT COUNT(c) FROM Cliente c WHERE c.email LIKE 'demo.cli%@tektra.local'");
        long instaladores = contar("SELECT COUNT(i) FROM Instalador i WHERE i.email LIKE 'demo.inst%@tektra.local'");
        long marcas = contar("SELECT COUNT(m) FROM Marca m WHERE m.nome LIKE 'DEMO %'");
        long modelos = contar("SELECT COUNT(m) FROM Modelo m WHERE m.nome LIKE 'DEMO %'");
        long tipos = contar("SELECT COUNT(t) FROM Tipo t WHERE t.nome LIKE 'DEMO %'");
        long chips = contar("SELECT COUNT(a) FROM Acessorio a WHERE a.observacao LIKE 'DEMO-CHIP%'");
        long acessorios = contar("SELECT COUNT(a) FROM Acessorio a WHERE a.identificador LIKE 'DEMO-GEN-%'");
        long kits = contar("SELECT COUNT(k) FROM Kit k WHERE k.nome LIKE 'DEMO Kit %'");
        long itens = contar("SELECT COUNT(i) FROM KitItem i JOIN i.kit k WHERE k.nome LIKE 'DEMO Kit %'");
        long rastreadores = contar("SELECT COUNT(r) FROM Rastreador r WHERE r.id LIKE 'DEMO-R-%'");
        long movimentos = contar("SELECT COUNT(m) FROM Movimentacao m WHERE m.observacoes LIKE 'DEMO-MOV-%'");
        long agendamentos = contar("SELECT COUNT(a) FROM Agendamento a WHERE a.observacoes LIKE 'DEMO-AG-%'");
        long ocorrencias = contar("SELECT COUNT(o) FROM Ocorrencia o WHERE o.descricao LIKE 'DEMO-OC-%'");
        long alertas = contar("SELECT COUNT(a) FROM alertas a WHERE a.titulo LIKE 'DEMO-AL-%'");
        long pacotes = contar("SELECT COUNT(p) FROM PacoteRastreio p WHERE p.detalhes LIKE 'DEMO-PACOTE%'");
        long sessoes = contar("SELECT COUNT(s) FROM ChatSession s WHERE s.title LIKE 'DEMO Chat %'");
        long mensagens = contar(
                "SELECT COUNT(m) FROM ChatMessage m WHERE m.sessionId IN (SELECT s.id FROM ChatSession s WHERE s.title LIKE 'DEMO Chat %')"
        );
        return "presentes usuarios=" + usuarios
                + " clientes=" + clientes
                + " instaladores=" + instaladores
                + " marcas=" + marcas
                + " modelos=" + modelos
                + " tipos=" + tipos
                + " chips=" + chips
                + " acessorios=" + acessorios
                + " kits=" + kits
                + " kitItens=" + itens
                + " rastreadores=" + rastreadores
                + " movimentacoes=" + movimentos
                + " agendamentos=" + agendamentos
                + " ocorrencias=" + ocorrencias
                + " alertas=" + alertas
                + " pacotes=" + pacotes
                + " sessoesChat=" + sessoes
                + " mensagensChat=" + mensagens;
    }

    private PlanoMovimento planoMovimento(int i) {
        if (i <= 20) {
            return new PlanoMovimento(i, Evento.RETIRADA, TipoOperacao.COMODATO, TipoContrato.PADRAO,
                    200, true, EstadoEquipamentoRetirada.values()[(i - 1) % 3], null, ((i - 1) % CLIENTES) + 1);
        }
        if (i <= 70) {
            int rastreador = 40 + (i - 20);
            boolean venda = i % 5 == 0;
            TipoContrato contrato = i % 2 == 0 ? TipoContrato.PADRAO : TipoContrato.CUSTOMIZADO;
            LocalDate fim = LocalDate.now().plusDays(venda ? 0 : (i % 11 == 0 ? 6 : 140));
            return new PlanoMovimento(rastreador, Evento.INSTALACAO, venda ? TipoOperacao.VENDIDO : TipoOperacao.COMODATO,
                    contrato, 60, true, EstadoEquipamentoRetirada.BOM_ESTADO, venda ? null : fim, ((i - 1) % CLIENTES) + 1);
        }
        if (i <= 85) {
            return manutencao(i, 90 + (i - 70), 30);
        }
        if (i <= 97) {
            return manutencao(i, 105 + (i - 85), 25);
        }
        if (i <= 107) {
            return manutencao(i, 117 + (i - 97), 18);
        }
        if (i <= 117) {
            return instalacaoAtiva(i, 127 + (i - 107), 40);
        }
        if (i <= 125) {
            return instalacaoAtiva(i, 137 + (i - 117), 35);
        }
        if (i <= 133) {
            int rastreador = 145 + (i - 125);
            return new PlanoMovimento(rastreador, Evento.INSTALACAO, TipoOperacao.COMODATO, TipoContrato.CUSTOMIZADO,
                    80, true, EstadoEquipamentoRetirada.BOM_ESTADO, LocalDate.now().minusDays(12), ((i - 1) % CLIENTES) + 1);
        }
        if (i <= 140) {
            return new PlanoMovimento(153 + (i - 133), Evento.RETIRADA, TipoOperacao.COMODATO, TipoContrato.CUSTOMIZADO,
                    15, false, EstadoEquipamentoRetirada.DANIFICADO, null, ((i - 1) % CLIENTES) + 1);
        }
        if (i <= 148) {
            return new PlanoMovimento(41 + (i - 141), Evento.TRANSFERENCIA, TipoOperacao.COMODATO, TipoContrato.PADRAO,
                    120, true, EstadoEquipamentoRetirada.BOM_ESTADO, LocalDate.now().plusMonths(4), ((i * 3) % CLIENTES) + 1);
        }
        if (i <= 156) {
            return new PlanoMovimento(50 + (i - 149), Evento.INSTALACAO, TipoOperacao.VENDIDO, TipoContrato.PADRAO,
                    150, true, EstadoEquipamentoRetirada.BOM_ESTADO, null, ((i * 5) % CLIENTES) + 1);
        }
        return new PlanoMovimento(60 + (i - 157), Evento.MANUTENCAO, i % 2 == 0 ? TipoOperacao.VENDIDO : TipoOperacao.COMODATO,
                TipoContrato.CUSTOMIZADO, 90, true, EstadoEquipamentoRetirada.PRECISA_MANUTENCAO, LocalDate.now().plusMonths(2),
                ((i * 2) % CLIENTES) + 1);
    }

    private PlanoMovimento manutencao(int i, int rastreador, int dias) {
        return new PlanoMovimento(rastreador, Evento.MANUTENCAO, TipoOperacao.COMODATO, TipoContrato.PADRAO,
                dias, true, EstadoEquipamentoRetirada.PRECISA_MANUTENCAO, LocalDate.now().plusMonths(3), ((i - 1) % CLIENTES) + 1);
    }

    private PlanoMovimento instalacaoAtiva(int i, int rastreador, int dias) {
        return new PlanoMovimento(rastreador, Evento.INSTALACAO, TipoOperacao.COMODATO, TipoContrato.PADRAO,
                dias, true, EstadoEquipamentoRetirada.BOM_ESTADO, LocalDate.now().plusMonths(8), ((i - 1) % CLIENTES) + 1);
    }

    private StatusRastreador statusRastreador(int n) {
        if (n <= 40) return StatusRastreador.DISPONIVEL;
        if (n <= 90) return StatusRastreador.EM_USO;
        if (n <= 105) return StatusRastreador.EM_MANUTENCAO;
        if (n <= 117) return StatusRastreador.PRECISA_MANUTENCAO;
        if (n <= 127) return StatusRastreador.DANIFICADO;
        if (n <= 137) return StatusRastreador.AGUARDANDO_RETIRADA;
        if (n <= 145) return StatusRastreador.RETIRADA_AGENDADA;
        if (n <= 153) return StatusRastreador.CONTRATO_VENCIDO;
        return StatusRastreador.NAO_RECUPERADO;
    }

    private User buscarUsuario(String login) {
        return buscarUm("SELECT u FROM users u WHERE u.login = :login", "login", login, User.class);
    }

    private boolean existeItem(Long kitId, String referencia) {
        Long total = entityManager.createQuery(
                        "SELECT COUNT(i) FROM KitItem i WHERE i.kit.id = :kit AND i.referenciaId = :ref", Long.class)
                .setParameter("kit", kitId)
                .setParameter("ref", referencia)
                .getSingleResult();
        return total != null && total > 0;
    }

    private boolean existe(String jpql, String param, Object value) {
        return !entityManager.createQuery(jpql)
                .setParameter(param, value)
                .setMaxResults(1)
                .getResultList()
                .isEmpty();
    }

    private boolean existe(String jpql, String p1, Object v1, String p2, Object v2) {
        return !entityManager.createQuery(jpql)
                .setParameter(p1, v1)
                .setParameter(p2, v2)
                .setMaxResults(1)
                .getResultList()
                .isEmpty();
    }

    private <T> T buscarUm(String jpql, String param, Object value, Class<T> tipo) {
        List<T> lista = entityManager.createQuery(jpql, tipo)
                .setParameter(param, value)
                .setMaxResults(1)
                .getResultList();
        return lista.isEmpty() ? null : lista.get(0);
    }

    private long contar(String jpql) {
        Long total = entityManager.createQuery(jpql, Long.class).getSingleResult();
        return total == null ? 0 : total;
    }

    private static List<FuncionarioDemo> funcionarios() {
        List<String> quaseTudo = ScreenPermission.allKeys().stream()
                .filter(chave -> !ScreenPermission.MONITORAMENTO.getKey().equals(chave))
                .toList();
        return List.of(
                new FuncionarioDemo("demo.ana.souza@tektra.local", "Ana Souza", telefone(11), List.of(ScreenPermission.CLIENTES.getKey())),
                new FuncionarioDemo("demo.bruno.lima@tektra.local", "Bruno Lima", telefone(12), List.of(ScreenPermission.RASTREADORES.getKey(), ScreenPermission.ACESSORIOS.getKey())),
                new FuncionarioDemo("demo.carla.mendes@tektra.local", "Carla Mendes", telefone(13), List.of(ScreenPermission.OCORRENCIAS.getKey())),
                new FuncionarioDemo("demo.diego.alves@tektra.local", "Diego Alves", telefone(14), List.of(ScreenPermission.OCORRENCIAS.getKey(), ScreenPermission.ALERTAS.getKey())),
                new FuncionarioDemo("demo.elena.rocha@tektra.local", "Elena Rocha", telefone(15), List.of(ScreenPermission.MOVIMENTACOES.getKey(), ScreenPermission.AGENDAMENTOS.getKey())),
                new FuncionarioDemo("demo.fabio.nunes@tektra.local", "Fabio Nunes", telefone(16), List.of(ScreenPermission.INSTALADORES.getKey())),
                new FuncionarioDemo("demo.gisele.pires@tektra.local", "Gisele Pires", telefone(17), List.of(ScreenPermission.CORREIOS.getKey(), ScreenPermission.CHAT.getKey())),
                new FuncionarioDemo("demo.heitor.campos@tektra.local", "Heitor Campos", telefone(18), List.of(ScreenPermission.EQUIPAMENTOS_GERENCIAR.getKey(), ScreenPermission.ACESSORIOS.getKey(), ScreenPermission.RASTREADORES.getKey())),
                new FuncionarioDemo("demo.irene.farias@tektra.local", "Irene Farias", telefone(19), quaseTudo),
                new FuncionarioDemo("demo.joao.barros@tektra.local", "João Barros", telefone(20), List.of(ScreenPermission.MONITORAMENTO.getKey(), ScreenPermission.DASHBOARD.getKey(), ScreenPermission.ALERTAS.getKey()))
        );
    }

    private static String nomePessoa(int i) {
        String nome = NOMES[Math.floorMod(i, NOMES.length)];
        String meio = SOBRENOMES[Math.floorMod(i, SOBRENOMES.length)];
        String fim = SOBRENOMES[Math.floorMod(i * 3 + 7, SOBRENOMES.length)];
        if (meio.equals(fim)) {
            fim = SOBRENOMES[Math.floorMod(i + 11, SOBRENOMES.length)];
        }
        return nome + " " + meio + " " + fim;
    }

    private static String nomeEmpresa(int i) {
        return FANTASIAS[Math.floorMod(i, FANTASIAS.length)] + " " + SOBRENOMES[Math.floorMod(i, SOBRENOMES.length)] + " Ltda";
    }

    private static String nomeCliente(int i) {
        return i % 5 == 0 ? nomeEmpresa(i) : nomePessoa(i);
    }

    private static String documentoCliente(int i) {
        if (i % 5 == 0) {
            return mascararCnpj(completarCnpj(String.format("%012d", 450000000000L + i)));
        }
        return mascararCpf(completarCpf(String.format("%09d", 390000000 + i)));
    }

    private static String emailCliente(int i) {
        return String.format("demo.cli%03d@tektra.local", i);
    }

    private static String emailInstalador(int i) {
        return String.format("demo.inst%02d@tektra.local", i);
    }

    private static String idRastreador(int i) {
        return String.format("DEMO-R-%03d", i);
    }

    private static String telefone(int i) {
        int ddd = DDDS[Math.floorMod(i, DDDS.length)];
        return String.format("(%02d) 9%04d-%04d", ddd, 8000 + (i % 1000), 1000 + (i % 9000));
    }

    private static String placa(int i) {
        int bloco = (i - 1) / 100;
        int resto = (i - 1) % 100;
        char letra = (char) ('A' + (bloco % 26));
        return String.format("DM%c%d%c%02d", letra, (bloco / 26) % 10, letra, resto);
    }

    private static String sigla(String nome) {
        StringBuilder sb = new StringBuilder();
        for (String parte : nome.split(" ")) {
            if (!parte.isBlank()) {
                sb.append(Character.toUpperCase(parte.charAt(0)));
            }
        }
        String valor = sb.toString();
        return valor.length() >= 2 ? valor.substring(0, 2) : (valor + "X");
    }

    private static void validarGeradorDocumento() {
        if (!"52998224725".equals(completarCpf("529982247"))) {
            throw new IllegalStateException("Gerador de CPF da seed não confere com o dígito oficial.");
        }
        if (!"11444777000161".equals(completarCnpj("114447770001"))) {
            throw new IllegalStateException("Gerador de CNPJ da seed não confere com o dígito oficial.");
        }
    }

    private static String completarCpf(String nove) {
        String com1 = nove + digitoCpf(nove, 9);
        return com1 + digitoCpf(com1, 10);
    }

    private static String completarCnpj(String doze) {
        String com1 = doze + digitoCnpj(doze, PESOS_CNPJ_1);
        return com1 + digitoCnpj(com1, PESOS_CNPJ_2);
    }

    private static int digitoCpf(String n, int len) {
        int soma = 0;
        for (int i = 0; i < len; i++) {
            soma += (n.charAt(i) - '0') * (len + 1 - i);
        }
        int resto = (soma * 10) % 11;
        return resto == 10 ? 0 : resto;
    }

    private static int digitoCnpj(String n, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) {
            soma += (n.charAt(i) - '0') * pesos[i];
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }

    private static String mascararCpf(String d) {
        return d.substring(0, 3) + "." + d.substring(3, 6) + "." + d.substring(6, 9) + "-" + d.substring(9);
    }

    private static String mascararCnpj(String d) {
        return d.substring(0, 2) + "." + d.substring(2, 5) + "." + d.substring(5, 8) + "/" + d.substring(8, 12) + "-" + d.substring(12);
    }

    private record EnderecoDemo(String cep, String logradouro, String bairro, String cidade, String uf) {}

    private record FuncionarioDemo(String login, String nome, String telefone, List<String> telas) {}

    private record PlanoMovimento(
            int rastreador,
            Evento evento,
            TipoOperacao operacao,
            TipoContrato contrato,
            int diasAtras,
            boolean recuperado,
            EstadoEquipamentoRetirada estado,
            LocalDate fimContrato,
            int cliente
    ) {}
}
