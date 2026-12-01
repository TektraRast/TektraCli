package com.tektra.Backend.services;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AiClientsTest {

    @Test
    void openAiLeRespostaDoHttpMockado() {
        RestTemplate http = mock(RestTemplate.class);
        when(http.postForEntity(anyString(), any(), eq(String.class))).thenReturn(ResponseEntity.ok(
                "{\"choices\":[{\"message\":{\"content\":\"olá\"}}],\"usage\":{\"prompt_tokens\":2,\"completion_tokens\":3,\"total_tokens\":5}}"
        ));

        OpenAiClient.OpenAiResult result = new OpenAiClient(http).chatCompletion(
                "chave-de-teste",
                "gpt-4o-mini",
                List.of(new OpenAiClient.OpenAiMessage("user", "oi"))
        );

        assertThat(result.content()).isEqualTo("olá");
        assertThat(result.totalTokens()).isEqualTo(5);
        assertThat(result.model()).isEqualTo("gpt-4o-mini");
    }

    @Test
    void openAiMarca429ETimeoutComoFallbackE400ComoNao() {
        RestTemplate limitado = mock(RestTemplate.class);
        when(limitado.postForEntity(anyString(), any(), eq(String.class)))
                .thenThrow(HttpClientErrorException.create(
                        HttpStatus.TOO_MANY_REQUESTS, "rate", new HttpHeaders(), new byte[0], StandardCharsets.UTF_8
                ));
        assertThatThrownBy(() -> new OpenAiClient(limitado).chatCompletion("k", "m", List.of()))
                .isInstanceOf(AiCallException.class)
                .extracting(ex -> ((AiCallException) ex).fallbackEligible())
                .isEqualTo(true);

        RestTemplate timeout = mock(RestTemplate.class);
        when(timeout.postForEntity(anyString(), any(), eq(String.class)))
                .thenThrow(new ResourceAccessException("Read timed out"));
        assertThatThrownBy(() -> new OpenAiClient(timeout).chatCompletion("k", "m", List.of()))
                .isInstanceOf(AiCallException.class)
                .extracting(ex -> ((AiCallException) ex).fallbackEligible())
                .isEqualTo(true);

        RestTemplate pedidoRuim = mock(RestTemplate.class);
        when(pedidoRuim.postForEntity(anyString(), any(), eq(String.class)))
                .thenThrow(HttpClientErrorException.create(
                        HttpStatus.BAD_REQUEST, "bad", new HttpHeaders(), new byte[0], StandardCharsets.UTF_8
                ));
        assertThatThrownBy(() -> new OpenAiClient(pedidoRuim).chatCompletion("k", "m", List.of()))
                .isInstanceOf(AiCallException.class)
                .extracting(ex -> ((AiCallException) ex).fallbackEligible())
                .isEqualTo(false);
    }

    @Test
    void geminiLeGenerateContentMockado() {
        RestTemplate http = mock(RestTemplate.class);
        when(http.postForEntity(anyString(), any(), eq(String.class))).thenReturn(ResponseEntity.ok(
                "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"resposta gemini\"}]}}],\"usageMetadata\":{\"promptTokenCount\":4,\"candidatesTokenCount\":6,\"totalTokenCount\":10}}"
        ));

        OpenAiClient.OpenAiResult result = new GeminiClient(http).generate(
                "chave-gemini-teste",
                "gemini-2.5-flash",
                List.of(
                        new OpenAiClient.OpenAiMessage("system", "seja breve"),
                        new OpenAiClient.OpenAiMessage("user", "oi")
                )
        );

        assertThat(result.content()).isEqualTo("resposta gemini");
        assertThat(result.model()).isEqualTo("gemini-2.5-flash");
        assertThat(result.totalTokens()).isEqualTo(10);
    }

    @Test
    void chatUsaOpenAiECaiParaGeminiEmErro5xx() {
        OpenAiClient openAi = mock(OpenAiClient.class);
        GeminiClient gemini = mock(GeminiClient.class);
        List<OpenAiClient.OpenAiMessage> mensagens = List.of(new OpenAiClient.OpenAiMessage("user", "oi"));
        when(openAi.chatCompletion(anyString(), anyString(), eq(mensagens)))
                .thenThrow(new AiCallException("Falha ao chamar OpenAI (HTTP 503).", true));
        when(gemini.generate(anyString(), anyString(), eq(mensagens)))
                .thenReturn(new OpenAiClient.OpenAiResult("pelo gemini", 1, 1, 2, "gemini-2.5-flash"));

        AiCompletionService service = new AiCompletionService(
                openAi, gemini, "chave-openai-teste", "gpt-4o-mini", "chave-gemini-teste", "gemini-2.5-flash"
        );

        OpenAiClient.OpenAiResult result = service.complete(mensagens);

        assertThat(result.content()).isEqualTo("pelo gemini");
        assertThat(result.model()).isEqualTo("gemini-2.5-flash");
        verify(openAi).chatCompletion(anyString(), eq("gpt-4o-mini"), eq(mensagens));
        verify(gemini).generate(anyString(), eq("gemini-2.5-flash"), eq(mensagens));
    }

    @Test
    void erro400DaOpenAiNaoChamaGemini() {
        OpenAiClient openAi = mock(OpenAiClient.class);
        GeminiClient gemini = mock(GeminiClient.class);
        when(openAi.chatCompletion(anyString(), anyString(), any()))
                .thenThrow(new AiCallException("Falha ao chamar OpenAI (HTTP 400).", false));

        AiCompletionService service = new AiCompletionService(
                openAi, gemini, "chave-openai-teste", "gpt-4o-mini", "chave-gemini-teste", "gemini-2.5-flash"
        );

        assertThatThrownBy(() -> service.complete(List.of()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("HTTP 400");
        verify(gemini, never()).generate(anyString(), anyString(), any());
    }

    @Test
    void semChavesExplicaOndeConfigurar() {
        AiCompletionService service = new AiCompletionService(
                mock(OpenAiClient.class), mock(GeminiClient.class), "  ", "gpt-4o-mini", "", "gemini-2.5-flash"
        );

        assertThat(service.algumaConfigurada()).isFalse();
        assertThatThrownBy(() -> service.complete(List.of()))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("OPENAI_API_KEY")
                .hasMessageContaining("GEMINI_API_KEY");
    }

    @Test
    void openAi5xxNoClienteHttpTambemCaiNoGemini() {
        RestTemplate http = mock(RestTemplate.class);
        when(http.postForEntity(anyString(), any(), eq(String.class)))
                .thenThrow(HttpServerErrorException.create(
                        HttpStatus.BAD_GATEWAY, "bad gateway", new HttpHeaders(), new byte[0], StandardCharsets.UTF_8
                ));
        OpenAiClient openAi = new OpenAiClient(http);
        GeminiClient gemini = mock(GeminiClient.class);
        when(gemini.generate(anyString(), anyString(), any()))
                .thenReturn(new OpenAiClient.OpenAiResult("ok", 1, 1, 2, "gemini-2.5-flash"));

        AiCompletionService service = new AiCompletionService(
                openAi, gemini, "chave-openai-teste", "gpt-4o-mini", "chave-gemini-teste", "gemini-2.5-flash"
        );

        assertThat(service.complete(List.of(new OpenAiClient.OpenAiMessage("user", "oi"))).content()).isEqualTo("ok");
    }
}
