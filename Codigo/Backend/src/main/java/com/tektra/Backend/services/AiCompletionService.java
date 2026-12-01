package com.tektra.Backend.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;

/**
 * Tenta a OpenAI e, se a chamada falhar por rede, 429, 5xx ou timeout, tenta o Gemini.
 * As chaves ficam só no servidor.
 */
@Service
public class AiCompletionService {

    private final OpenAiClient openAiClient;
    private final GeminiClient geminiClient;
    private final String openaiKey;
    private final String openaiModel;
    private final String geminiKey;
    private final String geminiModel;

    public AiCompletionService(
            OpenAiClient openAiClient,
            GeminiClient geminiClient,
            @Value("${openai.api-key:}") String openaiKey,
            @Value("${openai.model:gpt-4o-mini}") String openaiModel,
            @Value("${gemini.api-key:}") String geminiKey,
            @Value("${gemini.model:gemini-2.5-flash}") String geminiModel
    ) {
        this.openAiClient = openAiClient;
        this.geminiClient = geminiClient;
        this.openaiKey = openaiKey;
        this.openaiModel = openaiModel == null || openaiModel.isBlank() ? "gpt-4o-mini" : openaiModel.trim();
        this.geminiKey = geminiKey;
        this.geminiModel = geminiModel == null || geminiModel.isBlank() ? "gemini-2.5-flash" : geminiModel.trim();
    }

    public boolean openaiConfigurada() {
        return presente(openaiKey);
    }

    public boolean geminiConfigurada() {
        return presente(geminiKey);
    }

    public boolean algumaConfigurada() {
        return openaiConfigurada() || geminiConfigurada();
    }

    public String provedorPrincipal() {
        if (openaiConfigurada()) {
            return "openai";
        }
        if (geminiConfigurada()) {
            return "gemini";
        }
        return "nenhum";
    }

    public String modeloPrincipal() {
        if (openaiConfigurada()) {
            return openaiModel;
        }
        return geminiModel;
    }

    public OpenAiClient.OpenAiResult complete(List<OpenAiClient.OpenAiMessage> messages) {
        AiCallException falhaOpenai = null;
        if (openaiConfigurada()) {
            try {
                return openAiClient.chatCompletion(openaiKey, openaiModel, messages);
            } catch (AiCallException e) {
                if (!e.fallbackEligible() || !geminiConfigurada()) {
                    throw new IllegalArgumentException(mensagemVisivel(e), e);
                }
                falhaOpenai = e;
            }
        }

        if (geminiConfigurada()) {
            try {
                return geminiClient.generate(geminiKey, geminiModel, messages);
            } catch (AiCallException e) {
                String prefixo = falhaOpenai != null
                        ? "A OpenAI falhou e o Gemini também não respondeu. "
                        : "";
                throw new IllegalArgumentException(prefixo + mensagemVisivel(e), e);
            }
        }

        if (falhaOpenai != null) {
            throw new IllegalArgumentException(mensagemVisivel(falhaOpenai), falhaOpenai);
        }
        throw new IllegalArgumentException(
                "Nenhuma chave de IA configurada no servidor. Defina OPENAI_API_KEY ou GEMINI_API_KEY."
        );
    }

    private static boolean presente(String valor) {
        return valor != null && !valor.isBlank();
    }

    private static String mensagemVisivel(AiCallException e) {
        String texto = e.getMessage() == null ? "Falha ao consultar a IA." : e.getMessage();
        return texto.replaceAll("(?i)sk-[A-Za-z0-9_\\-]+", "[redacted]");
    }
}
