package com.tektra.Backend.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class OpenAiClient {

    private static final String OPENAI_URL = "https://api.openai.com/v1/chat/completions";

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    public OpenAiClient() {
        this(defaultRestTemplate());
    }

    public OpenAiClient(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public record OpenAiMessage(String role, String content) {
    }

    public record OpenAiResult(String content, int promptTokens, int completionTokens, int totalTokens, String model) {
        public OpenAiResult(String content, int promptTokens, int completionTokens, int totalTokens) {
            this(content, promptTokens, completionTokens, totalTokens, "");
        }
    }

    public OpenAiResult chatCompletion(String apiKey, String model, List<OpenAiMessage> messages) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiKey);

            List<Map<String, String>> payloadMessages = new ArrayList<>();
            for (OpenAiMessage message : messages) {
                Map<String, String> item = new LinkedHashMap<>();
                item.put("role", message.role());
                item.put("content", message.content());
                payloadMessages.add(item);
            }

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put("messages", payloadMessages);

            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(OPENAI_URL, entity, String.class);

            JsonNode root = objectMapper.readTree(response.getBody());
            String content = root.path("choices").path(0).path("message").path("content").asText("");

            JsonNode usage = root.path("usage");
            int promptTokens = usage.path("prompt_tokens").asInt(0);
            int completionTokens = usage.path("completion_tokens").asInt(0);
            int totalTokens = usage.path("total_tokens").asInt(promptTokens + completionTokens);

            String modelo = model == null || model.isBlank() ? "gpt-4o-mini" : model;
            return new OpenAiResult(content, promptTokens, completionTokens, totalTokens, modelo);
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            boolean fallback = status == 429 || status >= 500;
            throw new AiCallException("Falha ao chamar OpenAI (HTTP " + status + ").", fallback, e);
        } catch (RestClientException e) {
            throw new AiCallException("Falha de rede ou timeout ao chamar OpenAI.", true, e);
        } catch (AiCallException e) {
            throw e;
        } catch (Exception e) {
            throw new AiCallException("Falha ao chamar OpenAI.", false, e);
        }
    }

    private static RestTemplate defaultRestTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(40));
        return new RestTemplate(factory);
    }
}
