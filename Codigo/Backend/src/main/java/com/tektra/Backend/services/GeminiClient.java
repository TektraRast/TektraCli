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
public class GeminiClient {

    private static final String GEMINI_URL =
            "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent";

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Autowired
    public GeminiClient() {
        this(defaultRestTemplate());
    }

    public GeminiClient(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public OpenAiClient.OpenAiResult generate(String apiKey, String model, List<OpenAiClient.OpenAiMessage> messages) {
        String modelo = model == null || model.isBlank() ? "gemini-2.5-flash" : model.trim();
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("x-goog-api-key", apiKey);

            StringBuilder system = new StringBuilder();
            List<Map<String, Object>> contents = new ArrayList<>();
            for (OpenAiClient.OpenAiMessage message : messages) {
                String role = message.role() == null ? "user" : message.role();
                if ("system".equals(role)) {
                    if (!system.isEmpty()) {
                        system.append("\n\n");
                    }
                    system.append(message.content() == null ? "" : message.content());
                    continue;
                }
                String geminiRole = "assistant".equals(role) ? "model" : "user";
                contents.add(content(geminiRole, message.content()));
            }
            if (contents.isEmpty()) {
                contents.add(content("user", " "));
            }

            Map<String, Object> body = new LinkedHashMap<>();
            if (!system.isEmpty()) {
                body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", system.toString()))));
            }
            body.put("contents", contents);

            String url = GEMINI_URL.formatted(modelo);
            HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);

            JsonNode root = objectMapper.readTree(response.getBody());
            String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
            JsonNode usage = root.path("usageMetadata");
            int promptTokens = usage.path("promptTokenCount").asInt(0);
            int completionTokens = usage.path("candidatesTokenCount").asInt(0);
            int totalTokens = usage.path("totalTokenCount").asInt(promptTokens + completionTokens);
            return new OpenAiClient.OpenAiResult(text, promptTokens, completionTokens, totalTokens, modelo);
        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();
            boolean fallback = status == 429 || status >= 500;
            throw new AiCallException("Falha ao chamar Gemini (HTTP " + status + ").", fallback, e);
        } catch (RestClientException e) {
            throw new AiCallException("Falha de rede ou timeout ao chamar Gemini.", true, e);
        } catch (AiCallException e) {
            throw e;
        } catch (Exception e) {
            throw new AiCallException("Falha ao chamar Gemini.", false, e);
        }
    }

    private static Map<String, Object> content(String role, String text) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("role", role);
        item.put("parts", List.of(Map.of("text", text == null ? "" : text)));
        return item;
    }

    private static RestTemplate defaultRestTemplate() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(40));
        return new RestTemplate(factory);
    }
}
