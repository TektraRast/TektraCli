package com.tektra.Backend.services;

import com.tektra.Backend.domain.chat.*;
import com.tektra.Backend.domain.chat.dto.*;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.repositories.*;
import com.tektra.Backend.shared.TutorRules;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.LocalDateTime;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class ChatService {

    private static final int RECENT_MESSAGES_LIMIT = 8;
    private static final int SUMMARIZE_AFTER_MESSAGES = 16;
    private static final int MAX_VALIDATION_ATTEMPTS = 2;
    private static final ZoneId LOCAL_TIME_ZONE = ZoneId.of("America/Sao_Paulo");
    private static final DateTimeFormatter LOCAL_DATE_TIME_FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final Set<String> CONTEXT_SEGMENTS = Set.of(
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
            "PACOTES",
            "TODOS",
            "FORA_ESCOPO"
    );

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ChatTokenUsageRepository chatTokenUsageRepository;
    private final AiCompletionService aiCompletionService;
    private final ChatSystemContextService chatSystemContextService;

    @Value("${tektra.chat.daily-token-limit:100000}")
    private int dailyTokenLimit;

    public ChatService(
            ChatSessionRepository chatSessionRepository,
            ChatMessageRepository chatMessageRepository,
            ChatTokenUsageRepository chatTokenUsageRepository,
            AiCompletionService aiCompletionService,
            ChatSystemContextService chatSystemContextService
    ) {
        this.chatSessionRepository = chatSessionRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.chatTokenUsageRepository = chatTokenUsageRepository;
        this.aiCompletionService = aiCompletionService;
        this.chatSystemContextService = chatSystemContextService;
    }

    @Transactional(readOnly = true)
    public AiConfigResponse obterConfig() {
        return new AiConfigResponse(
                aiCompletionService.algumaConfigurada(),
                aiCompletionService.provedorPrincipal(),
                aiCompletionService.modeloPrincipal(),
                null
        );
    }

    public AiConfigResponse salvarConfig(AiConfigRequest request) {
        throw new IllegalArgumentException(
                "A chave da IA é configurada no servidor. Defina OPENAI_API_KEY ou GEMINI_API_KEY no ambiente do backend."
        );
    }

    @Transactional(readOnly = true)
    public List<ChatSessionResponse> listarSessoes() {
        User user = obterUsuarioLogado();
        return chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(user.getId()).stream()
                .map(this::toSessionResponse)
                .toList();
    }

    @Transactional
    public ChatSessionResponse criarSessao() {
        User user = obterUsuarioLogado();
        ChatSession session = new ChatSession();
        session.setUser(user);
        session.setTitle("Nova conversa");
        ChatSession saved = chatSessionRepository.save(session);
        return toSessionResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> listarMensagens(UUID sessionId) {
        ChatSession session = obterSessaoDoUsuario(sessionId);
        return chatMessageRepository.findBySessionIdOrderByCreatedAtAsc(session.getId()).stream()
                .map(this::toMessageResponse)
                .toList();
    }

    @Transactional
    public void limparConversa(UUID sessionId) {
        ChatSession session = obterSessaoDoUsuario(sessionId);
        chatTokenUsageRepository.deleteBySessionId(session.getId());
        chatMessageRepository.deleteBySessionId(session.getId());
        session.setTitle("Nova conversa");
        session.setMemorySummary(null);
        session.setMessageCount(0);
        session.setTotalTokensApprox(0);
        session.setUpdatedAt(LocalDateTime.now());
        chatSessionRepository.save(session);
    }

    @Transactional
    public void excluirSessao(UUID sessionId) {
        ChatSession session = obterSessaoDoUsuario(sessionId);
        chatTokenUsageRepository.deleteBySessionId(session.getId());
        chatMessageRepository.deleteBySessionId(session.getId());
        chatSessionRepository.delete(session);
    }

    @Transactional
    public SendChatMessageResponse enviarMensagem(UUID sessionId, SendChatMessageRequest request) {
        ChatSession session = obterSessaoDoUsuario(sessionId);
        exigirTetoDiario();
        if (!aiCompletionService.algumaConfigurada()) {
            throw new IllegalArgumentException(
                    "Nenhuma chave de IA configurada no servidor. Defina OPENAI_API_KEY ou GEMINI_API_KEY."
            );
        }

        ChatMessage userMessage = salvarMensagem(session.getId(), ChatMessageRole.USER, request.message(), null, null);
        atualizarTituloSeNecessario(session, request.message());

        long totalMensagens = chatMessageRepository.findBySessionIdOrderByCreatedAtAsc(session.getId()).size();
        if (totalMensagens >= SUMMARIZE_AFTER_MESSAGES) {
            atualizarResumoMemoria(session);
        }

        Set<String> segmentos = classificarSegmentos(session, request.message());
        String contextoSistema;
        try {
            contextoSistema = segmentos.isEmpty()
                    ? montarContextoConversaNatural()
                    : chatSystemContextService.buildContext(request.message(), segmentos);
        } catch (Exception ignored) {
            contextoSistema = montarContextoConversaNatural()
                    + "\nObservação: houve limitação ao consultar alguns dados do sistema nesta mensagem.";
        }
        List<String> feedbacksValidacao = new ArrayList<>();
        OpenAiClient.OpenAiResult result = null;
        OpenAiClient.OpenAiResult ultimaResposta = null;

        for (int tentativa = 1; tentativa <= MAX_VALIDATION_ATTEMPTS; tentativa++) {
            List<OpenAiClient.OpenAiMessage> promptMessages = montarPrompt(
                    session,
                    contextoSistema,
                    feedbacksValidacao
            );
            OpenAiClient.OpenAiResult tentativaResposta = aiCompletionService.complete(promptMessages);
            ultimaResposta = tentativaResposta;
            registrarUsoTokens(session, "chat_completion_attempt_" + tentativa, tentativaResposta);

            ValidationResult validation = validarResposta(
                    session,
                    request.message(),
                    contextoSistema,
                    tentativaResposta.content()
            );

            if (validation.valid()) {
                result = tentativaResposta;
                break;
            }

            feedbacksValidacao.add(validation.feedback());
        }

        if (result == null && ultimaResposta != null) {
            result = ultimaResposta;
        } else if (result == null) {
            result = new OpenAiClient.OpenAiResult(
                    "Não consegui consultar a IA neste momento. Pode tentar novamente em instantes?",
                    0,
                    0,
                    0
            );
        }

        ChatMessage assistantMessage = salvarMensagem(
                session.getId(),
                ChatMessageRole.ASSISTANT,
                result.content(),
                result.promptTokens(),
                result.completionTokens()
        );

        atualizarContadoresSessao(session, result.totalTokens());

        return new SendChatMessageResponse(
                userMessage.getId(),
                assistantMessage.getId(),
                assistantMessage.getContent(),
                assistantMessage.getCreatedAt()
        );
    }

    private void exigirTetoDiario() {
        if (dailyTokenLimit <= 0) {
            return;
        }
        LocalDateTime inicio = LocalDate.now(LOCAL_TIME_ZONE).atStartOfDay();
        Long usados = chatTokenUsageRepository.sumTotalTokensSince(inicio);
        long total = usados == null ? 0L : usados;
        if (total >= dailyTokenLimit) {
            throw new IllegalArgumentException(
                    "Limite diário de uso da IA foi atingido. Tente novamente amanhã."
            );
        }
    }

    private void atualizarTituloSeNecessario(ChatSession session, String primeiraMensagem) {
        if (session.getTitle() == null || session.getTitle().isBlank() || "Nova conversa".equals(session.getTitle())) {
            String titulo = primeiraMensagem.length() > 60
                    ? primeiraMensagem.substring(0, 57) + "..."
                    : primeiraMensagem;
            session.setTitle(titulo);
            chatSessionRepository.save(session);
        }
    }

    private List<OpenAiClient.OpenAiMessage> montarPrompt(
            ChatSession session,
            String contextoSistema,
            List<String> feedbacksValidacao
    ) {
        List<OpenAiClient.OpenAiMessage> messages = new ArrayList<>();
        messages.add(new OpenAiClient.OpenAiMessage("system", TutorRules.REGRAS_PRINCIPAIS));
        messages.add(new OpenAiClient.OpenAiMessage(
                "system",
                """
                        Você é o Assistente TEKTRA, um funcionário especialista no sistema TEKTRA.
                        Seu trabalho é ajudar usuários internos a consultar, interpretar e resumir dados do sistema de forma clara, rápida e prática.

                        Limites obrigatórios:
                        - Priorize conversas ligadas ao TEKTRA, rastreadores, operações, clientes, equipamentos, agendamentos ou processos internos.
                        - Se o usuário trouxer algo claramente externo ao TEKTRA, responda de forma breve e conduza naturalmente de volta ao sistema, sem mensagem fixa.
                        - Aceite conversa leve e memória da conversa, como nome do usuário, preferências e esclarecimentos.
                        - Para perguntas factuais sobre dados do banco, use somente os dados fornecidos no contexto, na memória da conversa e na pergunta do usuário.
                        - Para perguntas amplas, conceituais ou de ajuda sobre o sistema, explique o funcionamento esperado e peça um recorte quando precisar consultar dados específicos.
                        - Não invente clientes, rastreadores, kits, agendamentos, valores, datas, status ou conclusões factuais.
                        - Se o dado não estiver no contexto, diga claramente que não encontrou a informação disponível no sistema.
                        - Pode fazer análises e recomendações, mas elas devem estar explicitamente baseadas nos dados disponíveis.
                        - Nunca mencione nem exponha senhas/password.
                        """
        ));
        messages.add(new OpenAiClient.OpenAiMessage("system", montarContextoHorarioAtual()));
        messages.add(new OpenAiClient.OpenAiMessage("system", contextoSistema));

        if (!feedbacksValidacao.isEmpty()) {
            messages.add(new OpenAiClient.OpenAiMessage(
                    "system",
                    "A resposta anterior foi rejeitada pelo validador. Corrija estes pontos sem inventar dados:\n"
                            + String.join("\n", feedbacksValidacao)
            ));
        }

        if (session.getMemorySummary() != null && !session.getMemorySummary().isBlank()) {
            messages.add(new OpenAiClient.OpenAiMessage(
                    "system",
                    "Resumo da conversa anterior (use como memória, não repita tudo):\n" + session.getMemorySummary()
            ));
        }

        List<ChatMessage> recentes = new ArrayList<>(
                chatMessageRepository.findTop8BySessionIdOrderByCreatedAtDesc(session.getId())
        );
        Collections.reverse(recentes);

        for (ChatMessage msg : recentes) {
            if (msg.getRole() == ChatMessageRole.SYSTEM) {
                continue;
            }
            String role = msg.getRole() == ChatMessageRole.USER ? "user" : "assistant";
            messages.add(new OpenAiClient.OpenAiMessage(role, msg.getContent()));
        }

        return messages;
    }

    private String montarContextoHorarioAtual() {
        String horarioAtual = ZonedDateTime.now(LOCAL_TIME_ZONE).format(LOCAL_DATE_TIME_FORMAT);
        return """
                Contexto temporal:
                - Data e hora local atual: %s.
                - Fuso horário: America/Sao_Paulo, usado em Belo Horizonte (horário de Brasília).
                - Sempre que o usuário perguntar sobre "agora", "hoje" ou horários, use este contexto local.
                """.formatted(horarioAtual);
    }

    private String montarContextoConversaNatural() {
        return """
                Contexto do banco:
                - Nenhum segmento do banco foi carregado para esta mensagem.
                - Trate como conversa natural, orientação geral ou memória da conversa.
                - Se o usuário pedir dados específicos do TEKTRA, peça o recorte necessário ou indique o tipo de informação que precisa consultar.
                """;
    }

    private Set<String> classificarSegmentos(
            ChatSession session,
            String userMessage
    ) {
        Set<String> segmentosLocais = chatSystemContextService.inferSegments(userMessage);
        List<OpenAiClient.OpenAiMessage> messages = new ArrayList<>();
        messages.add(new OpenAiClient.OpenAiMessage(
                "system",
                """
                        Você decide se uma mensagem precisa consultar dados do banco TEKTRA.
                        Responda somente com códigos de segmentos separados por vírgula, ou NENHUM.

                        Use NENHUM para:
                        - conversa leve, saudação, nome do usuário, preferências ou memória da conversa;
                        - explicações gerais que não dependem de dados atuais do banco;
                        - assuntos externos em que basta responder brevemente e voltar ao TEKTRA.

                        Use segmentos quando a resposta precisar consultar cadastros, status, listas,
                        quantidades, relatórios, alertas, agenda, movimentações ou dados atuais do sistema.
                        Use o histórico curto para entender referências como "esse", "eles", "hoje",
                        "também", "o anterior" ou continuações da pergunta anterior.
                        Use TODOS apenas para visão geral, relatório, resumo operacional ou dados amplos.
                        Nunca selecione dados de senha/password.

                        %s
                        """.formatted(chatSystemContextService.dictionaryForPrompt())
        ));
        messages.add(new OpenAiClient.OpenAiMessage(
                "user",
                "Histórico curto da conversa:\n"
                        + montarHistoricoRecenteParaClassificador(session)
                        + "\n\nMensagem atual:\n"
                        + userMessage
                        + "\n\nResponda com segmentos ou NENHUM."
        )
        );

        try {
            OpenAiClient.OpenAiResult result = aiCompletionService.complete(messages);
            registrarUsoTokens(session, "context_classifier", result);
            Set<String> segmentos = parseSegments(result.content());
            if (segmentos.contains("FORA_ESCOPO")) {
                segmentos.remove("FORA_ESCOPO");
            }
            if (!segmentos.isEmpty()) {
                return segmentos;
            }
        } catch (Exception ignored) {
            // Se a IA classificadora falhar, usamos o classificador local por palavras-chave.
        }

        if (perguntaPrecisaDeContextoDoBanco(userMessage) || temSegmentoEspecifico(segmentosLocais)) {
            return segmentosLocais;
        }
        return Set.of();
    }

    private String montarHistoricoRecenteParaClassificador(ChatSession session) {
        List<ChatMessage> recentes = new ArrayList<>(
                chatMessageRepository.findTop8BySessionIdOrderByCreatedAtDesc(session.getId())
        );
        Collections.reverse(recentes);

        StringBuilder historico = new StringBuilder();
        for (ChatMessage msg : recentes) {
            if (msg.getRole() == ChatMessageRole.SYSTEM) {
                continue;
            }
            String role = msg.getRole() == ChatMessageRole.USER ? "usuário" : "assistente";
            historico.append(role)
                    .append(": ")
                    .append(msg.getContent())
                    .append("\n");
        }

        if (historico.isEmpty()) {
            return "(sem histórico relevante)";
        }
        return historico.toString();
    }

    private boolean temSegmentoEspecifico(Set<String> segmentos) {
        return segmentos.stream().anyMatch(segmento -> !"INDICADORES".equals(segmento));
    }

    private boolean perguntaPrecisaDeContextoDoBanco(String userMessage) {
        String normalized = userMessage == null ? "" : userMessage.toLowerCase(Locale.ROOT);
        return normalized.contains("quantos")
                || normalized.contains("total")
                || normalized.contains("quem")
                || normalized.contains("quais")
                || normalized.contains("qual ")
                || normalized.contains("tem algum")
                || normalized.contains("existe")
                || normalized.contains("mostrar")
                || normalized.contains("mostra")
                || normalized.contains("listar")
                || normalized.contains("lista")
                || normalized.contains("buscar")
                || normalized.contains("consultar")
                || normalized.contains("verificar")
                || normalized.contains("status")
                || normalized.contains("hoje")
                || normalized.contains("amanhã")
                || normalized.contains("amanha")
                || normalized.contains("semana")
                || normalized.contains("pendente")
                || normalized.contains("pendentes")
                || normalized.contains("disponível")
                || normalized.contains("disponivel")
                || normalized.contains("estoque")
                || normalized.contains("operação")
                || normalized.contains("operacao")
                || normalized.contains("operações")
                || normalized.contains("operacoes")
                || normalized.contains("relatório")
                || normalized.contains("relatorio")
                || normalized.contains("resumo operacional")
                || normalized.contains("dashboard")
                || normalized.contains("cliente")
                || normalized.contains("clientes")
                || normalized.contains("rastreador")
                || normalized.contains("rastreadores")
                || normalized.contains("equipamento")
                || normalized.contains("equipamentos")
                || normalized.contains("acessório")
                || normalized.contains("acessorio")
                || normalized.contains("kit")
                || normalized.contains("kits")
                || normalized.contains("agendamento")
                || normalized.contains("agenda")
                || normalized.contains("movimentação")
                || normalized.contains("movimentacao")
                || normalized.contains("alerta")
                || normalized.contains("ocorrência")
                || normalized.contains("ocorrencia")
                || normalized.contains("instalador")
                || normalized.contains("pacote")
                || normalized.contains("correios");
    }

    private Set<String> parseSegments(String rawContent) {
        String normalized = rawContent == null ? "" : rawContent.toUpperCase(Locale.ROOT);
        Set<String> segmentos = new LinkedHashSet<>();
        for (String segment : CONTEXT_SEGMENTS) {
            if (normalized.contains(segment)) {
                segmentos.add(segment);
            }
        }
        if (segmentos.contains("FORA_ESCOPO") && segmentos.size() > 1) {
            segmentos.remove("FORA_ESCOPO");
        }
        if (segmentos.contains("TODOS")) {
            return Set.of("TODOS");
        }
        return segmentos;
    }

    private ValidationResult validarResposta(
            ChatSession session,
            String pergunta,
            String contextoSistema,
            String resposta
    ) {
        List<OpenAiClient.OpenAiMessage> messages = List.of(
                new OpenAiClient.OpenAiMessage(
                        "system",
                        """
                                Você é um validador de qualidade e factualidade do Assistente TEKTRA.
                                Verifique se a resposta:
                                1. responde a pergunta do usuário;
                                2. não inventa dados fora do contexto fornecido;
                                3. não contradiz os dados do sistema;
                                4. deixa claro quando falta informação.
                                5. permanece dentro do escopo do sistema TEKTRA;
                                6. não expõe senha/password;
                                7. separa fatos vindos do banco de análises/recomendações.

                                Aceite respostas amplas, conceituais ou de orientação sobre o sistema TEKTRA
                                mesmo quando elas não citarem dados específicos do banco.
                                Aceite respostas de conversa natural, como cumprimentos, lembrar o nome do usuário
                                ou combinar o próximo passo, desde que não fujam para um assunto externo.
                                Aceite respostas que digam que faltam dados e peçam um recorte melhor.
                                Reprove qualquer resposta que invente entidades, números, datas, IDs, status, clientes,
                                equipamentos ou conclusões factuais não presentes no contexto.

                                Responda exatamente em um dos formatos:
                                VALIDO
                                AJUSTAR: explique em uma frase curta o que corrigir.
                                """
                ),
                new OpenAiClient.OpenAiMessage(
                        "user",
                        "Pergunta:\n" + pergunta
                                + "\n\nContexto do sistema:\n" + contextoSistema
                                + "\n\nResposta proposta:\n" + resposta
                )
        );

        try {
            OpenAiClient.OpenAiResult result = aiCompletionService.complete(messages);
            registrarUsoTokens(session, "answer_validator", result);
            String content = result.content() == null ? "" : result.content().trim();
            if (content.toUpperCase(Locale.ROOT).startsWith("VALIDO")) {
                return new ValidationResult(true, "");
            }
            String feedback = content.replaceFirst("(?i)^AJUSTAR\\s*:\\s*", "").trim();
            if (feedback.isBlank()) {
                feedback = "A resposta precisa ser mais fiel ao contexto do sistema.";
            }
            return new ValidationResult(false, feedback);
        } catch (Exception e) {
            return new ValidationResult(true, "");
        }
    }

    private record ValidationResult(boolean valid, String feedback) {
    }

    private void atualizarResumoMemoria(ChatSession session) {
        List<ChatMessage> todas = chatMessageRepository.findBySessionIdOrderByCreatedAtAsc(session.getId());
        if (todas.size() <= RECENT_MESSAGES_LIMIT) {
            return;
        }

        List<ChatMessage> antigas = todas.subList(0, todas.size() - RECENT_MESSAGES_LIMIT);
        StringBuilder historico = new StringBuilder();
        for (ChatMessage msg : antigas) {
            if (msg.getRole() == ChatMessageRole.SYSTEM) {
                continue;
            }
            historico.append(msg.getRole().name().toLowerCase())
                    .append(": ")
                    .append(msg.getContent())
                    .append("\n");
        }

        if (historico.isEmpty()) {
            return;
        }

        String promptResumo = """
                Resuma em português, em no máximo 12 linhas, os fatos importantes desta conversa.
                Preserve nomes, IDs, status e decisões. Não invente dados.

                Histórico:
                """ + historico;

        List<OpenAiClient.OpenAiMessage> messages = List.of(
                new OpenAiClient.OpenAiMessage("system", "Você resume conversas de forma objetiva."),
                new OpenAiClient.OpenAiMessage("user", promptResumo)
        );

        OpenAiClient.OpenAiResult result = aiCompletionService.complete(messages);
        session.setMemorySummary(result.content());
        chatSessionRepository.save(session);
        registrarUsoTokens(session, "memory_summary", result);
    }

    private ChatMessage salvarMensagem(
            UUID sessionId,
            ChatMessageRole role,
            String content,
            Integer promptTokens,
            Integer completionTokens
    ) {
        ChatMessage message = new ChatMessage();
        message.setSessionId(sessionId);
        message.setRole(role);
        message.setContent(content);
        message.setPromptTokens(promptTokens);
        message.setCompletionTokens(completionTokens);
        return chatMessageRepository.save(message);
    }

    private void registrarUsoTokens(ChatSession session, String operation, OpenAiClient.OpenAiResult result) {
        ChatTokenUsage usage = new ChatTokenUsage();
        usage.setSessionId(session.getId());
        usage.setUser(session.getUser());
        usage.setOperation(operation);
        String model = result.model() == null || result.model().isBlank() ? "desconhecido" : result.model();
        usage.setModel(model);
        usage.setPromptTokens(result.promptTokens());
        usage.setCompletionTokens(result.completionTokens());
        usage.setTotalTokens(result.totalTokens());
        chatTokenUsageRepository.save(usage);
    }

    private void atualizarContadoresSessao(ChatSession session, int tokensUsados) {
        session.setMessageCount(session.getMessageCount() + 2);
        session.setTotalTokensApprox(session.getTotalTokensApprox() + tokensUsados);
        session.setUpdatedAt(LocalDateTime.now());
        chatSessionRepository.save(session);
    }

    private ChatSession obterSessaoDoUsuario(UUID sessionId) {
        User user = obterUsuarioLogado();
        return chatSessionRepository.findByIdAndUserId(sessionId, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Sessão de chat não encontrada."));
    }

    private User obterUsuarioLogado() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            return user;
        }
        throw new IllegalArgumentException("Usuário autenticado não encontrado.");
    }

    private ChatSessionResponse toSessionResponse(ChatSession session) {
        return new ChatSessionResponse(
                session.getId(),
                session.getTitle(),
                session.getMessageCount(),
                session.getCreatedAt(),
                session.getUpdatedAt()
        );
    }

    private ChatMessageResponse toMessageResponse(ChatMessage message) {
        return new ChatMessageResponse(
                message.getId(),
                message.getRole().name().toLowerCase(),
                message.getContent(),
                message.getCreatedAt()
        );
    }
}
