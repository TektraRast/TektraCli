package com.tektra.Backend.services;

import com.tektra.Backend.domain.chat.ChatMessage;
import com.tektra.Backend.domain.chat.ChatSession;
import com.tektra.Backend.domain.chat.dto.SendChatMessageRequest;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.repositories.ChatMessageRepository;
import com.tektra.Backend.repositories.ChatSessionRepository;
import com.tektra.Backend.repositories.ChatTokenUsageRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ChatServiceTest {

    private final RestTemplate http = mock(RestTemplate.class);
    private final ChatSessionRepository sessoes = mock(ChatSessionRepository.class);
    private final ChatMessageRepository mensagens = mock(ChatMessageRepository.class);
    private final ChatTokenUsageRepository usos = mock(ChatTokenUsageRepository.class);
    private final ChatSystemContextService contexto = mock(ChatSystemContextService.class);
    private ChatService service;
    private ChatSession sessao;

    @BeforeEach
    void preparar() {
        User usuario = new User("ana.admin", "Ana", "senha", UserRole.ADMIN);
        usuario.setId(UUID.randomUUID());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities())
        );

        sessao = new ChatSession();
        sessao.setId(UUID.randomUUID());
        sessao.setUser(usuario);
        sessao.setTitle("Nova conversa");

        when(sessoes.findByIdAndUserId(sessao.getId(), usuario.getId())).thenReturn(Optional.of(sessao));
        when(sessoes.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        AtomicLong ids = new AtomicLong(1);
        when(mensagens.save(any())).thenAnswer(invocation -> {
            ChatMessage mensagem = invocation.getArgument(0);
            if (mensagem.getId() == null) {
                mensagem.setId(ids.getAndIncrement());
            }
            return mensagem;
        });
        when(contexto.inferSegments(anyString())).thenReturn(Set.of());
        when(contexto.dictionaryForPrompt()).thenReturn("dicionario de teste");

        AiCompletionService ia = new AiCompletionService(
                new OpenAiClient(http),
                new GeminiClient(http),
                "chave-openai-teste",
                "gpt-4o-mini",
                "chave-gemini-teste",
                "gemini-2.5-flash"
        );
        service = new ChatService(sessoes, mensagens, usos, ia, contexto);
    }

    @AfterEach
    void limpar() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void promptUsaAssistenteTektraECaiNoGeminiQuandoOpenAiFalhar() {
        List<String> corpos = new ArrayList<>();
        when(http.postForEntity(anyString(), any(), eq(String.class))).thenAnswer(invocation -> {
            Object urlArg = invocation.getArgument(0);
            Object corpoArg = invocation.getArgument(1);
            String url = String.valueOf(urlArg);
            corpos.add(String.valueOf(corpoArg));
            if (url.contains("api.openai.com")) {
                throw HttpServerErrorException.create(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "indisponivel",
                        new HttpHeaders(),
                        new byte[0],
                        StandardCharsets.UTF_8
                );
            }
            String pedido = corpos.get(corpos.size() - 1);
            String texto = "resposta vinda do gemini";
            if (pedido.contains("validador de qualidade")) {
                texto = "VALIDO";
            } else if (pedido.contains("decide se uma mensagem")) {
                texto = "NENHUM";
            }
            return ResponseEntity.ok(
                    "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"" + texto + "\"}]}}],"
                            + "\"usageMetadata\":{\"promptTokenCount\":1,\"candidatesTokenCount\":2,\"totalTokenCount\":3}}"
            );
        });

        var resposta = service.enviarMensagem(sessao.getId(), new SendChatMessageRequest("oi"));

        assertThat(resposta.answer()).isEqualTo("resposta vinda do gemini");
        assertThat(corpos).anyMatch(corpo -> corpo.contains("Assistente TEKTRA"));
        assertThat(corpos).anyMatch(corpo -> corpo.contains("api.openai.com") || corpo.contains("Bearer"));
        verify(http, org.mockito.Mockito.atLeastOnce()).postForEntity(anyString(), any(), eq(String.class));
    }

    @Test
    void tetoDiarioBloqueiaAntesDeChamarAIa() {
        ReflectionTestUtils.setField(service, "dailyTokenLimit", 10);
        when(usos.sumTotalTokensSince(any())).thenReturn(10L);

        assertThatThrownBy(() -> service.enviarMensagem(sessao.getId(), new SendChatMessageRequest("oi")))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Limite diário");

        verify(http, never()).postForEntity(anyString(), any(), eq(String.class));
    }
}
