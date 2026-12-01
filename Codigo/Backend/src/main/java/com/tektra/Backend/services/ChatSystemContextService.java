package com.tektra.Backend.services;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.agendamento.Agendamento;
import com.tektra.Backend.domain.alerta.Alerta;
import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.domain.cliente.ClienteRepository;
import com.tektra.Backend.domain.correios.PacoteRastreio;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.domain.equipamento.Marca;
import com.tektra.Backend.domain.equipamento.Modelo;
import com.tektra.Backend.domain.equipamento.Tipo;
import com.tektra.Backend.domain.instalador.Instalador;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.ocorrencia.Ocorrencia;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.AgendamentoRepository;
import com.tektra.Backend.domain.alerta.AlertaRepository;
import com.tektra.Backend.repositories.InstaladorRepository;
import com.tektra.Backend.repositories.KitRepository;
import com.tektra.Backend.repositories.MarcaRepository;
import com.tektra.Backend.repositories.ModeloRepository;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.repositories.OcorrenciaRepository;
import com.tektra.Backend.repositories.PacoteRastreioRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import com.tektra.Backend.repositories.TipoRepository;
import com.tektra.Backend.repositories.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.function.Consumer;

@Service
public class ChatSystemContextService {

    private static final int LIST_LIMIT = 12;
    private static final int FULL_AGENDAMENTOS_LIMIT = 80;
    private static final int WEEK_AGENDAMENTOS_LIMIT = 60;
    private final ThreadLocal<PromptPolicy> policyAtual = ThreadLocal.withInitial(PromptPolicy::omitir);
    private static final List<SegmentIndex> SEGMENT_INDEXES = List.of(
            new SegmentIndex(
                    "INDICADORES",
                    "Resumo e números gerais do sistema.",
                    "clientes, rastreadores, acessórios, kits, agendamentos, alertas",
                    List.of("indicador", "indicadores", "dashboard", "geral", "resumo", "relatorio", "relatório", "operacional", "quantos", "total", "totais", "visao geral", "visão geral")
            ),
            new SegmentIndex(
                    "USUARIOS",
                    "Usuários do sistema sem expor senhas.",
                    "users(id, login, name, role, telefone, created_at) - nunca incluir password",
                    List.of("usuario", "usuário", "usuarios", "usuários", "login", "perfil", "admin", "funcionario", "funcionário", "role", "permissao", "permissão")
            ),
            new SegmentIndex(
                    "CLIENTES",
                    "Dados cadastrais e status de clientes.",
                    "clientes(nome, cpf_cnpj, telefone, email, cidade, estado, ativo)",
                    List.of("cliente", "clientes", "cpf", "cnpj", "telefone", "email", "cidade", "estado", "endereco", "endereço", "ativo", "inativo")
            ),
            new SegmentIndex(
                    "INSTALADORES",
                    "Instaladores, contatos, localização e valores de serviço.",
                    "instaladores(nome_completo, telefone, email, cidade, estado, valor_instalacao, valor_manutencao, valor_retirada, ativo)",
                    List.of("instalador", "instaladores", "tecnico", "técnico", "instalacao", "instalação", "manutencao", "manutenção", "retirada", "valor instalacao", "valor instalação")
            ),
            new SegmentIndex(
                    "RASTREADORES",
                    "Rastreadores e configuração.",
                    "rastreador(id, marca, modelo, data_entrada, configurado, observacao)",
                    List.of("rastreador", "rastreadores", "tk", "imei", "configurado", "configuracao", "configuração", "manutencao", "manutenção")
            ),
            new SegmentIndex(
                    "ACESSORIOS",
                    "Acessórios, chips e vínculos com rastreadores.",
                    "acessorios(categoria, operadora, numero_telefone, iccid, rastreador_vinculado, nome, identificador, marca, modelo)",
                    List.of("acessorio", "acessório", "acessorios", "acessórios", "chip", "simcard", "iccid", "operadora", "telefone chip", "estoque", "vinculado")
            ),
            new SegmentIndex(
                    "MOVIMENTACOES",
                    "Histórico operacional de instalações, retiradas, transferências, venda e comodato.",
                    "movimentacoes(rastreador_id, tipo_operacao, evento, cliente, veiculo, placa, instalador_id, kit_id, responsavel, data_operacao)",
                    List.of("movimentacao", "movimentação", "movimentacoes", "movimentações", "instalacao", "instalação", "retirada", "transferencia", "transferência", "vendido", "venda", "comodato", "contrato", "veiculo", "veículo", "placa")
            ),
            new SegmentIndex(
                    "AGENDAMENTOS",
                    "Agenda operacional, status de visitas e associação com rastreador, acessório ou kit.",
                    "agendamentos(id, rastreador_id, acessorio_id, kit_id, instalador_id, cliente, tipo_agendamento, status, data_agendamento, horario_inicio), agendamento_acessorios",
                    List.of("agenda", "agendamento", "agendamentos", "visita", "hoje", "amanha", "amanhã", "semana", "agendado", "concluido", "concluído", "cancelado", "associado", "associada", "vinculado", "vinculada", "ligado", "ligada")
            ),
            new SegmentIndex(
                    "KITS",
                    "Kits disponíveis, composição operacional e relações com agendamentos/movimentações.",
                    "kits(id, nome, descricao, ativo), kit_itens(kit_id, tipo_item, referencia_id, nome_exibicao), agendamentos.kit_id, movimentacoes.kit_id",
                    List.of("kit", "kits", "compatibilidade", "compativel", "compatível", "composicao", "composição", "disponivel", "disponível", "associado", "associada", "relacionado", "relacionada")
            ),
            new SegmentIndex(
                    "CATALOGOS_EQUIPAMENTOS",
                    "Catálogos de marcas, modelos e tipos para equipamentos/acessórios.",
                    "marcas(nome, ativo), modelos(marca_id, nome, ativo), tipos(nome, ativo)",
                    List.of("marca", "marcas", "modelo", "modelos", "tipo", "tipos", "catalogo", "catálogo", "equipamento", "equipamentos")
            ),
            new SegmentIndex(
                    "ALERTAS_OCORRENCIAS",
                    "Alertas, prioridades, problemas e ocorrências.",
                    "alertas(prioridade, titulo, rastreador, veiculo, cliente, tipo, data, status), ocorrencia(veiculo_placa, data, responsavel, instalador, status_id, tipo_ocorrencia_id)",
                    List.of("alerta", "alertas", "ocorrencia", "ocorrência", "ocorrencias", "ocorrências", "problema", "pendencia", "pendência", "prioridade", "status")
            ),
            new SegmentIndex(
                    "PACOTES",
                    "Pacotes e rastreios dos Correios.",
                    "correios_pacotes(codigo, equipamento, destinatario, data_envio, detalhes)",
                    List.of("correio", "correios", "pacote", "pacotes", "rastreio", "envio", "destinatario", "destinatário", "entrega")
            ),
            new SegmentIndex(
                    "TODOS",
                    "Carrega todos os segmentos compactados.",
                    "Todos os segmentos acima, sempre sem senhas.",
                    List.of("tudo", "todos", "completo", "completa", "geral do sistema", "relatorio completo", "relatório completo", "resumo completo")
            )
    );

    private final ClienteRepository clienteRepository;
    private final UserRepository userRepository;
    private final InstaladorRepository instaladorRepository;
    private final AcessorioRepository acessorioRepository;
    private final RastreadorRepository rastreadorRepository;
    private final MovimentacaoRepository movimentacaoRepository;
    private final AgendamentoRepository agendamentoRepository;
    private final KitRepository kitRepository;
    private final OcorrenciaRepository ocorrenciaRepository;
    private final AlertaRepository alertaRepository;
    private final PacoteRastreioRepository pacoteRastreioRepository;
    private final MarcaRepository marcaRepository;
    private final ModeloRepository modeloRepository;
    private final TipoRepository tipoRepository;

    public ChatSystemContextService(
            ClienteRepository clienteRepository,
            UserRepository userRepository,
            InstaladorRepository instaladorRepository,
            AcessorioRepository acessorioRepository,
            RastreadorRepository rastreadorRepository,
            MovimentacaoRepository movimentacaoRepository,
            AgendamentoRepository agendamentoRepository,
            KitRepository kitRepository,
            OcorrenciaRepository ocorrenciaRepository,
            AlertaRepository alertaRepository,
            PacoteRastreioRepository pacoteRastreioRepository,
            MarcaRepository marcaRepository,
            ModeloRepository modeloRepository,
            TipoRepository tipoRepository
    ) {
        this.clienteRepository = clienteRepository;
        this.userRepository = userRepository;
        this.instaladorRepository = instaladorRepository;
        this.acessorioRepository = acessorioRepository;
        this.rastreadorRepository = rastreadorRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.agendamentoRepository = agendamentoRepository;
        this.kitRepository = kitRepository;
        this.ocorrenciaRepository = ocorrenciaRepository;
        this.alertaRepository = alertaRepository;
        this.pacoteRastreioRepository = pacoteRastreioRepository;
        this.marcaRepository = marcaRepository;
        this.modeloRepository = modeloRepository;
        this.tipoRepository = tipoRepository;
    }

    @Transactional(readOnly = true)
    public String buildContext(String userMessage) {
        return buildContext(userMessage, inferSegments(userMessage));
    }

    @Transactional(readOnly = true)
    public String buildContext(String userMessage, Set<String> selectedSegments) {
        policyAtual.set(policyDaPergunta(userMessage));
        try {
        Set<String> segments = selectedSegments == null || selectedSegments.isEmpty()
                ? inferSegments(userMessage)
                : selectedSegments;

        if (segments.contains("TODOS")) {
            segments = Set.of(
                    "INDICADORES",
                    "USUARIOS",
                    "CLIENTES",
                    "INSTALADORES",
                    "RASTREADORES",
                    "ACESSORIOS",
                    "MOVIMENTACOES",
                    "AGENDAMENTOS",
                    "KITS",
                    "CATALOGOS_EQUIPAMENTOS",
                    "ALERTAS_OCORRENCIAS",
                    "PACOTES"
            );
        }

        StringBuilder context = new StringBuilder();

        context.append("Resumo compacto de dados atuais do sistema TEKTRA. ")
                .append("Use estes dados como fonte da resposta; se não houver registros no contexto, diga que não encontrou registros para o recorte pedido.\n")
                .append("Segmentos carregados: ").append(String.join(", ", segments)).append(".\n");

        if (segments.contains("INDICADORES")) {
            appendSegmentoComSeguranca(context, "INDICADORES", this::appendIndicators);
        }
        if (segments.contains("USUARIOS")) {
            appendSegmentoComSeguranca(context, "USUARIOS", this::appendUsuarios);
        }
        if (segments.contains("CLIENTES")) {
            appendSegmentoComSeguranca(context, "CLIENTES", this::appendClientes);
        }
        if (segments.contains("INSTALADORES")) {
            appendSegmentoComSeguranca(context, "INSTALADORES", this::appendInstaladores);
        }
        if (segments.contains("RASTREADORES")) {
            appendSegmentoComSeguranca(context, "RASTREADORES", this::appendRastreadores);
        }
        if (segments.contains("ACESSORIOS")) {
            appendSegmentoComSeguranca(context, "ACESSORIOS", this::appendAcessorios);
        }
        if (segments.contains("MOVIMENTACOES")) {
            appendSegmentoComSeguranca(context, "MOVIMENTACOES", this::appendMovimentacoes);
        }
        if (segments.contains("AGENDAMENTOS")) {
            appendSegmentoComSeguranca(context, "AGENDAMENTOS", ctx -> appendAgendamentos(ctx, userMessage));
        }
        if (segments.contains("KITS")) {
            appendSegmentoComSeguranca(context, "KITS", this::appendKits);
        }
        if (segments.contains("KITS") && segments.contains("AGENDAMENTOS")) {
            appendSegmentoComSeguranca(context, "AGENDAMENTOS_KITS", this::appendAgendamentosAssociadosAKits);
        }
        if (segments.contains("KITS") && segments.contains("MOVIMENTACOES")) {
            appendSegmentoComSeguranca(context, "MOVIMENTACOES_KITS", this::appendMovimentacoesAssociadasAKits);
        }
        if (segments.contains("CATALOGOS_EQUIPAMENTOS")) {
            appendSegmentoComSeguranca(context, "CATALOGOS_EQUIPAMENTOS", this::appendCatalogosEquipamentos);
        }
        if (segments.contains("ALERTAS_OCORRENCIAS")) {
            appendSegmentoComSeguranca(context, "ALERTAS_OCORRENCIAS", this::appendAlertasEOcorrencias);
        }
        if (segments.contains("PACOTES")) {
            appendSegmentoComSeguranca(context, "PACOTES", this::appendPacotes);
        }

        return context.toString();
        } finally {
            policyAtual.remove();
        }
    }

    public Set<String> inferSegments(String userMessage) {
        Set<String> segments = new LinkedHashSet<>();

        segments.add("INDICADORES");
        for (SegmentIndex index : SEGMENT_INDEXES) {
            if (mentionsAny(normalize(userMessage), index.keywords().toArray(String[]::new))) {
                segments.add(index.code());
            }
        }
        applyRelationshipRules(normalize(userMessage), segments);

        return segments;
    }

    private void applyRelationshipRules(String normalizedMessage, Set<String> segments) {
        boolean mentionsKit = mentionsAny(normalizedMessage, "kit", "kits");
        boolean mentionsSchedule = mentionsAny(normalizedMessage, "agendamento", "agendamentos", "agenda", "visita");
        boolean mentionsMovement = mentionsAny(normalizedMessage, "movimentacao", "movimentação", "movimentacoes", "movimentações", "instalacao", "instalação", "retirada", "transferencia", "transferência");
        boolean asksRelationship = mentionsAny(normalizedMessage, "associado", "associada", "relacionado", "relacionada", "vinculado", "vinculada", "ligado", "ligada", "tem algum", "tinha algum", "existe", "ha algum", "há algum");

        if (mentionsKit && (mentionsSchedule || asksRelationship)) {
            segments.add("KITS");
            segments.add("AGENDAMENTOS");
        }
        if (mentionsKit && mentionsMovement) {
            segments.add("KITS");
            segments.add("MOVIMENTACOES");
        }
        if (mentionsSchedule && asksRelationship) {
            segments.add("AGENDAMENTOS");
        }
    }

    public String dictionaryForPrompt() {
        StringBuilder dictionary = new StringBuilder("Dicionário de segmentos do banco TEKTRA:\n");
        for (SegmentIndex index : SEGMENT_INDEXES) {
            dictionary.append("- ")
                    .append(index.code())
                    .append(": ")
                    .append(index.description())
                    .append(" | tabelas/campos: ")
                    .append(index.tablesAndFields())
                    .append(" | palavras: ")
                    .append(String.join(", ", index.keywords()))
                    .append(".\n");
        }
        dictionary.append("Regra absoluta: nunca carregar nem expor campo de senha/password.\n");
        dictionary.append("Não inclua telefone, e-mail, placa nem identificador de rastreador, a menos que a pergunta peça esses dados.\n");
        return dictionary.toString();
    }

    private void appendIndicators(StringBuilder context) {
        long clientesAtivos = clienteRepository.countByAtivoTrue();
        long clientesInativos = clienteRepository.countByAtivoFalse();
        long rastreadores = rastreadorRepository.count();
        long acessorios = acessorioRepository.count();
        long kitsAtivos = kitRepository.findByAtivoTrueOrderByNomeAsc().size();
        long agendamentosPendentes = agendamentoRepository.countProximos(LocalDate.now());
        long alertasAbertos = alertaRepository.countAbertos();

        context.append("\nIndicadores gerais:\n")
                .append("- Clientes ativos: ").append(clientesAtivos)
                .append("; inativos: ").append(clientesInativos).append(".\n")
                .append("- Rastreadores cadastrados: ").append(rastreadores)
                .append("; acessórios cadastrados: ").append(acessorios)
                .append("; kits ativos: ").append(kitsAtivos).append(".\n")
                .append("- Agendamentos hoje/futuros: ").append(agendamentosPendentes)
                .append("; alertas aparentemente abertos: ").append(alertasAbertos).append(".\n");
    }

    private void appendClientes(StringBuilder context) {
        List<Cliente> clientes = clienteRepository.findByAtivoTrueOrderByNomeAsc().stream().limit(LIST_LIMIT).toList();
        context.append("\nClientes ativos (amostra):\n");
        clientes.forEach(c -> {
            context.append("- ")
                .append(safe(c.getNome()))
                .append(" | cidade/UF: ").append(safe(c.getCidade())).append("/").append(safe(c.getEstado()));
            if (policyAtual.get().contato()) {
                context.append(" | telefone: ").append(safe(c.getTelefone()))
                        .append(" | email: ").append(safe(c.getEmail()));
            }
            context.append(".\n");
        });
    }

    private void appendUsuarios(StringBuilder context) {
        List<User> users = userRepository.findAllByOrderByCreatedAtDesc().stream().limit(LIST_LIMIT).toList();
        context.append("\nUsuários do sistema (sem senhas):\n");
        users.forEach(u -> {
            context.append("- ")
                .append(safe(u.getName()))
                .append(" | perfil: ").append(safe(u.getRole()));
            if (policyAtual.get().contato()) {
                context.append(" | login: ").append(safe(u.getLogin()))
                        .append(" | telefone: ").append(safe(u.getTelefone()));
            }
            context.append(" | criado em: ").append(safe(u.getCreatedAt()))
                    .append(".\n");
        });
    }

    private void appendInstaladores(StringBuilder context) {
        List<Instalador> instaladores = instaladorRepository.findByAtivoTrueOrderByNomeCompletoAsc().stream()
                .limit(LIST_LIMIT)
                .toList();
        context.append("\nInstaladores ativos:\n");
        instaladores.forEach(i -> {
            context.append("- ")
                .append(safe(i.getNomeCompleto()))
                .append(" | cidade/UF: ").append(safe(i.getCidade())).append("/").append(safe(i.getEstado()));
            if (policyAtual.get().contato()) {
                context.append(" | telefone: ").append(safe(i.getTelefone()));
            }
            context.append(" | valores: instalação ").append(safe(i.getValorInstalacao()))
                .append(", manutenção ").append(safe(i.getValorManutencao()))
                .append(", retirada ").append(safe(i.getValorRetirada()))
                .append(".\n");
        });
    }

    private void appendRastreadores(StringBuilder context) {
        List<Rastreador> rastreadores = rastreadorRepository.findAllByOrderByUpdatedAtDesc(
                PageRequest.of(0, LIST_LIMIT, Sort.by(
                        Sort.Order.desc("updatedAt").with(Sort.NullHandling.NULLS_LAST)
                ))
        ).getContent();
        context.append("\nRastreadores recentes/cadastrados (amostra):\n");
        rastreadores.forEach(r -> {
            context.append("- ");
            if (policyAtual.get().identificador()) {
                context.append("ID ").append(safe(r.getId())).append(" | ");
            }
            context.append("marca/modelo: ").append(safe(r.getMarca())).append(" ").append(safe(r.getModelo()))
                .append(" | status: ").append(r.getStatus() != null ? safe(r.getStatus().name()) : "-")
                .append(" | configurado: ").append(safe(r.getConfigurado()))
                .append(" | entrada: ").append(safe(r.getDataEntrada()))
                .append(" | obs: ").append(shortText(r.getObservacao(), 90))
                .append(".\n");
        });
    }

    private void appendSegmentoComSeguranca(
            StringBuilder context,
            String segmento,
            Consumer<StringBuilder> appendAction
    ) {
        try {
            appendAction.accept(context);
        } catch (Exception ignored) {
            context.append("\n")
                    .append(segmento)
                    .append(": não foi possível carregar este trecho do banco agora.\n");
        }
    }

    private void appendAcessorios(StringBuilder context) {
        List<Acessorio> acessorios = acessorioRepository.findAllByOrderByIdAsc(
                PageRequest.of(0, LIST_LIMIT)
        ).getContent();
        context.append("\nAcessórios/chips (amostra):\n");
        acessorios.forEach(a -> {
            context.append("- ");
            if (policyAtual.get().identificador()) {
                context.append("ID ").append(a.getId()).append(" | ");
            }
            context.append("categoria: ").append(safe(a.getCategoria()))
                .append(" | nome: ").append(nomeAcessorioParaPrompt(a))
                .append(" | operadora: ").append(safe(a.getOperadora()));
            if (policyAtual.get().identificador()) {
                context.append(" | rastreador vinculado: ").append(safe(a.getRastreadorVinculado()));
            }
            context.append(".\n");
        });
    }

    private void appendMovimentacoes(StringBuilder context) {
        List<Movimentacao> movimentacoes = movimentacaoRepository.findTop100ByOrderByDataOperacaoDesc().stream()
                .limit(LIST_LIMIT)
                .toList();
        context.append("\nMovimentações recentes:\n");
        movimentacoes.forEach(m -> {
            context.append("- ")
                .append(safe(m.getDataOperacao()))
                .append(" | ").append(safe(m.getEvento())).append("/").append(safe(m.getTipoOperacao()));
            if (policyAtual.get().identificador()) {
                context.append(" | rastreador: ")
                        .append(m.getRastreador() != null ? safe(m.getRastreador().getId()) : "-");
            }
            context.append(" | cliente: ").append(safe(m.getCliente()));
            if (policyAtual.get().placa()) {
                context.append(" | veículo/placa: ").append(safe(m.getVeiculo())).append("/").append(safe(m.getPlaca()));
            } else {
                context.append(" | veículo: ").append(safe(m.getVeiculo()));
            }
            context.append(" | responsável: ").append(safe(m.getResponsavel()))
                .append(".\n");
        });
    }

    private void appendAgendamentos(StringBuilder context, String userMessage) {
        boolean listarTodos = pedeListaCompletaDeAgendamentos(userMessage);
        boolean listarSemana = pedeAgendamentosDaSemana(userMessage);
        LocalDate hoje = LocalDate.now();
        LocalDate inicioSemana = hoje.minusDays(hoje.getDayOfWeek().getValue() - DayOfWeek.MONDAY.getValue());
        LocalDate fimSemana = inicioSemana.plusDays(6);
        int limit = listarTodos ? FULL_AGENDAMENTOS_LIMIT : (listarSemana ? WEEK_AGENDAMENTOS_LIMIT : LIST_LIMIT);
        PageRequest pageable = PageRequest.of(0, limit);

        long totalEncontrado;
        List<Agendamento> agendamentos;
        if (listarTodos) {
            totalEncontrado = agendamentoRepository.count();
            agendamentos = agendamentoRepository
                    .findAllByOrderByDataAgendamentoAscHorarioInicioAsc(pageable)
                    .getContent();
        } else if (listarSemana) {
            totalEncontrado = agendamentoRepository.countByDataAgendamentoBetween(inicioSemana, fimSemana);
            agendamentos = agendamentoRepository
                    .findByDataAgendamentoBetweenOrderByDataAgendamentoAscHorarioInicioAsc(
                            inicioSemana, fimSemana, pageable
                    )
                    .getContent();
        } else {
            totalEncontrado = agendamentoRepository.countProximos(hoje);
            agendamentos = agendamentoRepository.findProximos(hoje, pageable).getContent();
        }

        if (listarTodos) {
            context.append("\nAgendamentos cadastrados no sistema:\n")
                    .append("- Total encontrado: ").append(totalEncontrado).append(".\n")
                    .append("- Itens enviados neste contexto: ").append(agendamentos.size()).append(".\n");
            if (totalEncontrado > agendamentos.size()) {
                context.append("- Observação: existem mais registros; peça filtro por período, status, cliente ou instalador para detalhar melhor.\n");
            }
        } else if (listarSemana) {
            context.append("\nAgendamentos desta semana (de ")
                    .append(inicioSemana).append(" até ").append(fimSemana).append("):\n")
                    .append("- Total encontrado no período: ").append(totalEncontrado).append(".\n")
                    .append("- Itens enviados neste contexto: ").append(agendamentos.size()).append(".\n");
        } else {
            context.append("\nPróximos agendamentos:\n");
        }

        if (agendamentos.isEmpty()) {
            context.append("- Nenhum agendamento encontrado para este recorte.\n");
            return;
        }

        agendamentos.forEach(a -> context.append("- #").append(a.getId())
                .append(" | ").append(safe(a.getDataAgendamento())).append(" ").append(safe(a.getHorarioInicio()))
                .append(" | status: ").append(safe(a.getStatus()))
                .append(" | tipo: ").append(safe(a.getTipoAgendamento()))
                .append(" | cliente: ").append(safe(a.getCliente()))
                .append(" | instalador: ").append(a.getInstalador() != null ? safe(a.getInstalador().getNomeCompleto()) : "-")
                .append(" | equipamento: ").append(equipamentoAgendamento(a))
                .append(" | kit associado: ").append(a.getKit() != null ? safe(a.getKit().getNome()) : "não")
                .append(" | observações: ").append(shortText(a.getObservacoes(), 90))
                .append(".\n"));
    }

    private void appendKits(StringBuilder context) {
        List<Kit> kits = kitRepository.findByAtivoTrueOrderByNomeAsc().stream().limit(LIST_LIMIT).toList();
        context.append("\nKits ativos:\n");
        kits.forEach(k -> context.append("- ID ").append(k.getId())
                .append(" | ").append(safe(k.getNome()))
                .append(" | descrição: ").append(shortText(k.getDescricao(), 120))
                .append(".\n"));
    }

    private void appendAgendamentosAssociadosAKits(StringBuilder context) {
        List<Agendamento> agendamentosComKit = agendamentoRepository
                .findByKitIsNotNullOrderByDataAgendamentoAscHorarioInicioAsc(PageRequest.of(0, LIST_LIMIT))
                .getContent();

        context.append("\nAgendamentos associados a kits:\n");
        if (agendamentosComKit.isEmpty()) {
            context.append("- Nenhum agendamento com kit associado foi encontrado no banco.\n");
            return;
        }

        agendamentosComKit.forEach(a -> context.append("- Agendamento #").append(a.getId())
                .append(" | kit: ").append(a.getKit() != null ? safe(a.getKit().getNome()) : "-")
                .append(" | cliente: ").append(safe(a.getCliente()))
                .append(" | data/hora: ").append(safe(a.getDataAgendamento())).append(" ").append(safe(a.getHorarioInicio()))
                .append(" | status: ").append(safe(a.getStatus()))
                .append(" | tipo: ").append(safe(a.getTipoAgendamento()))
                .append(" | instalador: ").append(a.getInstalador() != null ? safe(a.getInstalador().getNomeCompleto()) : "-")
                .append(" | acessórios do kit no agendamento: ").append(acessoriosKitResumo(a))
                .append(" | observações: ").append(shortText(a.getObservacoes(), 100))
                .append(".\n"));
    }

    private void appendMovimentacoesAssociadasAKits(StringBuilder context) {
        List<Movimentacao> movimentacoesComKit = movimentacaoRepository
                .findByKitIsNotNullOrderByDataOperacaoDesc(PageRequest.of(0, LIST_LIMIT))
                .getContent();

        context.append("\nMovimentações associadas a kits:\n");
        if (movimentacoesComKit.isEmpty()) {
            context.append("- Nenhuma movimentação com kit associado foi encontrada no banco.\n");
            return;
        }

        movimentacoesComKit.forEach(m -> {
            context.append("- Movimentação #").append(m.getId())
                .append(" | kit: ").append(m.getKit() != null ? safe(m.getKit().getNome()) : "-")
                .append(" | evento/operação: ").append(safe(m.getEvento())).append("/").append(safe(m.getTipoOperacao()))
                .append(" | cliente: ").append(safe(m.getCliente()));
            if (policyAtual.get().identificador()) {
                context.append(" | rastreador: ")
                        .append(m.getRastreador() != null ? safe(m.getRastreador().getId()) : "-");
            }
            if (policyAtual.get().placa()) {
                context.append(" | veículo/placa: ").append(safe(m.getVeiculo())).append("/").append(safe(m.getPlaca()));
            }
            context.append(" | data: ").append(safe(m.getDataOperacao()))
                .append(".\n");
        });
    }

    private void appendCatalogosEquipamentos(StringBuilder context) {
        List<Marca> marcas = marcaRepository.findAll(
                PageRequest.of(0, LIST_LIMIT, Sort.by("nome"))
        ).getContent();
        List<Modelo> modelos = modeloRepository.findAll(
                PageRequest.of(0, LIST_LIMIT, Sort.by("nome"))
        ).getContent();
        List<Tipo> tipos = tipoRepository.findAll(
                PageRequest.of(0, LIST_LIMIT, Sort.by("nome"))
        ).getContent();

        context.append("\nCatálogos de equipamentos:\n");
        context.append("- Marcas: ");
        context.append(String.join(", ", marcas.stream()
                .map(m -> safe(m.getNome()) + " (" + (m.isAtivo() ? "ativo" : "inativo") + ")")
                .toList()));
        context.append(".\n");

        context.append("- Modelos: ");
        context.append(String.join(", ", modelos.stream()
                .map(m -> safe(m.getNome())
                        + " / marca " + (m.getMarca() != null ? safe(m.getMarca().getNome()) : "-")
                        + " (" + (m.isAtivo() ? "ativo" : "inativo") + ")")
                .toList()));
        context.append(".\n");

        context.append("- Tipos: ");
        context.append(String.join(", ", tipos.stream()
                .map(t -> safe(t.getNome()) + " (" + (t.isAtivo() ? "ativo" : "inativo") + ")")
                .toList()));
        context.append(".\n");
    }

    private void appendAlertasEOcorrencias(StringBuilder context) {
        List<Alerta> alertas = alertaRepository.findAllByOrderByDataDescIdDesc(
                PageRequest.of(0, LIST_LIMIT)
        ).getContent();
        List<Ocorrencia> ocorrencias = ocorrenciaRepository.findAllByOrderByIdDesc(
                PageRequest.of(0, LIST_LIMIT)
        ).getContent();

        context.append("\nAlertas recentes:\n");
        alertas.forEach(a -> {
            context.append("- ")
                .append(safe(a.getPrioridade())).append(" | ").append(safe(a.getTitulo()))
                .append(" | status: ").append(safe(a.getStatus()))
                .append(" | cliente: ").append(safe(a.getCliente()));
            if (policyAtual.get().identificador()) {
                context.append(" | rastreador: ").append(safe(a.getRastreador()));
            }
            context.append(".\n");
        });

        context.append("\nOcorrências (amostra):\n");
        ocorrencias.forEach(o -> {
            context.append("- ")
                .append(safe(o.getData()));
            if (policyAtual.get().placa()) {
                context.append(" | placa: ").append(safe(o.getVeiculoPlaca()));
            }
            context.append(" | status: ").append(o.getStatus() != null ? safe(o.getStatus().getNome()) : "-")
                .append(" | tipo: ").append(o.getTipoOcorrencia() != null ? safe(o.getTipoOcorrencia().getNome()) : "-")
                .append(" | responsável: ").append(safe(o.getResponsavel()))
                .append(".\n");
        });
    }

    private void appendPacotes(StringBuilder context) {
        List<PacoteRastreio> pacotes = pacoteRastreioRepository.findAllByOrderByCreatedAtDesc(
                org.springframework.data.domain.PageRequest.of(0, LIST_LIMIT)
        ).getContent();
        context.append("\nPacotes/rastreios cadastrados (amostra):\n");
        pacotes.forEach(p -> context.append("- ")
                .append(safe(p.getCodigo()))
                .append(" | equipamento: ").append(safe(p.getEquipamento()))
                .append(" | destinatário: ").append(safe(p.getDestinatario()))
                .append(" | envio: ").append(safe(p.getDataEnvio()))
                .append(" | detalhes: ").append(shortText(p.getDetalhes(), 100))
                .append(".\n"));
    }

    private String equipamentoAgendamento(Agendamento agendamento) {
        if (agendamento.getRastreador() != null) {
            if (policyAtual.get().identificador()) {
                return "rastreador " + safe(agendamento.getRastreador().getId());
            }
            return "rastreador";
        }
        if (agendamento.getAcessorio() != null) {
            return "acessório " + agendamento.getAcessorio().getId();
        }
        if (agendamento.getKit() != null) {
            return "kit " + safe(agendamento.getKit().getNome());
        }
        return "-";
    }

    private String acessoriosKitResumo(Agendamento agendamento) {
        if (agendamento.getAcessoriosKit() == null || agendamento.getAcessoriosKit().isEmpty()) {
            return "-";
        }
        return String.join(", ", agendamento.getAcessoriosKit().stream()
                .limit(8)
                .map(this::nomeAcessorioParaPrompt)
                .toList());
    }

    private boolean pedeListaCompletaDeAgendamentos(String userMessage) {
        String normalized = normalize(userMessage);
        return mentionsAny(
                normalized,
                "todos os agendamentos",
                "todos meus agendamentos",
                "todos agendamentos",
                "meus agendamentos",
                "listar agendamentos",
                "lista de agendamentos",
                "mostrar agendamentos",
                "mostra agendamentos",
                "ver agendamentos",
                "agendamentos cadastrados",
                "agendamentos do sistema"
        );
    }
    private boolean pedeAgendamentosDaSemana(String userMessage) {
        String normalized = normalize(userMessage);
        return mentionsAny(
                normalized,
                "agendamentos dessa semana",
                "agendamentos desta semana",
                "agendamentos da semana",
                "agenda dessa semana",
                "agenda desta semana",
                "essa semana",
                "esta semana",
                "dessa semana",
                "da semana",
                "semana atual"
        );
    }
    private String nomeAcessorioParaPrompt(Acessorio acessorio) {
        if (policyAtual.get().identificador()) {
            return firstNonBlank(acessorio.getNome(), acessorio.getIdentificador(), acessorio.getIccid());
        }
        if (acessorio.getNome() != null && !acessorio.getNome().isBlank()) {
            return acessorio.getNome().trim();
        }
        return "acessório";
    }

    private PromptPolicy policyDaPergunta(String userMessage) {
        String normalizada = normalize(userMessage);
        return new PromptPolicy(
                mentionsAny(normalizada, "telefone", "celular", "whatsapp", "contato", "email", "e-mail", "login"),
                mentionsAny(normalizada, "placa", "veiculo", "carro"),
                mentionsAny(normalizada, "identificador", "imei", "iccid", "numero de serie", "codigo do rastreador", "id do rastreador")
        );
    }

    private boolean mentionsAny(String text, String... terms) {
        for (String term : terms) {
            if (text.contains(normalize(term))) {
                return true;
            }
        }
        return false;
    }

    private String normalize(Object value) {
        return Objects.toString(value, "")
                .toLowerCase(Locale.ROOT)
                .replace("á", "a")
                .replace("à", "a")
                .replace("â", "a")
                .replace("ã", "a")
                .replace("é", "e")
                .replace("ê", "e")
                .replace("í", "i")
                .replace("ó", "o")
                .replace("ô", "o")
                .replace("õ", "o")
                .replace("ú", "u")
                .replace("ç", "c");
    }

    private String safe(Object value) {
        String text = Objects.toString(value, "").trim();
        return text.isBlank() ? "-" : text;
    }

    private String shortText(String value, int maxLength) {
        String text = safe(value);
        if (text.length() <= maxLength) {
            return text;
        }
        return text.substring(0, maxLength - 3) + "...";
    }

    private String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return "-";
    }

    private record PromptPolicy(boolean contato, boolean placa, boolean identificador) {
        static PromptPolicy omitir() {
            return new PromptPolicy(false, false, false);
        }
    }

    private record SegmentIndex(
            String code,
            String description,
            String tablesAndFields,
            List<String> keywords
    ) {
    }
}
