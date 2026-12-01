package com.tektra.Backend.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tektra.Backend.domain.correios.dto.RastreioCorreiosResponse;
import com.tektra.Backend.domain.correios.dto.RastreioCorreiosResponse.EventoRastreioItem;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class SeuRastreioService {

    private static final DateTimeFormatter DATA_ENTREGA_FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("America/Sao_Paulo"));
    private static final DateTimeFormatter DATA_HORA_FMT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(ZoneId.of("America/Sao_Paulo"));

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${seurastreio.api-key:}")
    private String apiKey;

    @Value("${seurastreio.base-url:https://seurastreio.com.br}")
    private String baseUrl;

    public boolean isConfigurado() {
        return apiKey != null && !apiKey.isBlank();
    }

    public RastreioCorreiosResponse rastrear(String codigoBruto) {
        String codigo = codigoBruto == null ? "" : codigoBruto.trim().toUpperCase(Locale.ROOT);
        if (codigo.isEmpty()) {
            return RastreioCorreiosResponse.indisponivel("Código de rastreio vazio.");
        }

        if (apiKey == null || apiKey.isBlank()) {
            return RastreioCorreiosResponse.indisponivel(
                    "Rastreio indisponível: configure SEURASTREIO_API_KEY no servidor.");
        }

        String url = baseUrl.replaceAll("/$", "")
                + "/api/public/rastreio/"
                + codigo;

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(apiKey.trim());
            HttpEntity<Void> entity = new HttpEntity<>(headers);

            ResponseEntity<String> response = restTemplate.exchange(
                    url,
                    HttpMethod.GET,
                    entity,
                    String.class
            );

            JsonNode root = objectMapper.readTree(response.getBody());
            return mapearResposta(root, codigo);
        } catch (RestClientResponseException ex) {
            return tratarErroHttp(ex, codigo);
        } catch (Exception ex) {
            return RastreioCorreiosResponse.indisponivel(
                    "Falha ao consultar rastreio: " + ex.getMessage());
        }
    }

    private RastreioCorreiosResponse tratarErroHttp(RestClientResponseException ex, String codigo) {
        try {
            JsonNode root = objectMapper.readTree(ex.getResponseBodyAsString());
            String mensagem = texto(root, "message");
            if (ex.getStatusCode().value() == 401) {
                return RastreioCorreiosResponse.indisponivel(
                        mensagem.isBlank()
                                ? "Chave SeuRastreio inválida ou ausente."
                                : mensagem);
            }
            if (ex.getStatusCode().value() == 429) {
                return RastreioCorreiosResponse.indisponivel(
                        mensagem.isBlank()
                                ? "Limite de consultas de rastreio atingido."
                                : mensagem);
            }
            return mapearResposta(root, codigo);
        } catch (Exception ignored) {
            return RastreioCorreiosResponse.indisponivel(
                    "Erro ao consultar rastreio (HTTP " + ex.getStatusCode().value() + ").");
        }
    }

    private RastreioCorreiosResponse mapearResposta(JsonNode root, String codigo) {
        if (root == null || root.isNull()) {
            return RastreioCorreiosResponse.indisponivel("Resposta vazia da API de rastreio.");
        }

        String statusApi = texto(root, "status");
        boolean success = root.path("success").asBoolean(false);

        if ("invalid_format".equals(statusApi) || "invalid_code".equals(statusApi)) {
            return RastreioCorreiosResponse.indisponivel(
                    texto(root, "message").isBlank()
                            ? "Código de rastreio inválido."
                            : texto(root, "message"));
        }

        if ("not_found".equals(statusApi)) {
            return new RastreioCorreiosResponse(
                    "Problema",
                    "Código não encontrado nos Correios",
                    "",
                    "",
                    List.of(),
                    linkDetalhes(root, codigo),
                    "Código não encontrado"
            );
        }

        if ("no_events".equals(statusApi)) {
            return new RastreioCorreiosResponse(
                    "Pendente",
                    "Aguardando postagem",
                    "",
                    "",
                    List.of(),
                    linkDetalhes(root, codigo),
                    texto(root, "message")
            );
        }

        if (!success && !"found".equals(statusApi)) {
            String msg = texto(root, "message");
            return RastreioCorreiosResponse.indisponivel(
                    msg.isBlank() ? "Falha ao rastrear encomenda." : msg);
        }

        JsonNode eventoRecente = root.path("eventoMaisRecente");
        List<EventoRastreioItem> eventos = new ArrayList<>();

        JsonNode historico = root.path("historico");
        if (historico.isArray() && !historico.isEmpty()) {
            for (JsonNode item : historico) {
                eventos.add(mapearEvento(item));
            }
        } else if (!eventoRecente.isMissingNode() && !eventoRecente.isNull()) {
            eventos.add(mapearEvento(eventoRecente));
        }

        if (eventos.isEmpty()) {
            return new RastreioCorreiosResponse(
                    "Pendente",
                    "Sem eventos de rastreio",
                    "",
                    "",
                    List.of(),
                    linkDetalhes(root, codigo),
                    texto(root, "message")
            );
        }

        EventoRastreioItem recente = eventos.get(0);
        EventoRastreioItem entrega = eventos.stream()
                .filter(e -> e.descricao().toLowerCase(Locale.ROOT).contains("entregue"))
                .findFirst()
                .orElse(null);

        return new RastreioCorreiosResponse(
                mapearStatusOperacional(recente.descricao()),
                recente.local(),
                entrega != null ? formatarDataEntrega(entrega.dataHora()) : "",
                formatarDataHora(recente.dataHora()),
                eventos,
                linkDetalhes(root, codigo),
                ""
        );
    }

    private EventoRastreioItem mapearEvento(JsonNode node) {
        return new EventoRastreioItem(
                texto(node, "data"),
                texto(node, "descricao"),
                texto(node, "local")
        );
    }

    private String mapearStatusOperacional(String descricao) {
        String s = (descricao == null ? "" : descricao).toLowerCase(Locale.ROOT);
        if (s.contains("não entregue")
                || s.contains("nao entregue")
                || s.contains("recusado")
                || s.contains("extraviado")
                || s.contains("erro")
                || s.contains("falha")
                || s.contains("problema")) return "Problema";
        if (s.contains("entregue")) return "Entregue";
        if (s.contains("saiu para entrega")) return "Saiu para entrega";
        if (s.contains("trânsito") || s.contains("transito") || s.contains("encaminhado")) return "Em trânsito";
        if (s.contains("devolvido") || s.contains("devolução") || s.contains("devolucao")) return "Devolvido";
        if (s.contains("postado") || s.contains("etiqueta emitida")) return "Em trânsito";
        return "Pendente";
    }

    private String formatarDataEntrega(String iso) {
        if (iso == null || iso.isBlank()) return "";
        try {
            return DATA_ENTREGA_FMT.format(Instant.parse(iso));
        } catch (Exception e) {
            return iso;
        }
    }

    private String formatarDataHora(String iso) {
        if (iso == null || iso.isBlank()) return "";
        try {
            return DATA_HORA_FMT.format(Instant.parse(iso));
        } catch (Exception e) {
            return iso;
        }
    }

    private String linkDetalhes(JsonNode root, String codigo) {
        String link = texto(root, "linkDetalhesCompletos");
        if (!link.isBlank()) return link;
        return "https://seurastreio.com.br/objetos/" + codigo;
    }

    private String texto(JsonNode node, String field) {
        if (node == null || node.isMissingNode() || node.isNull()) return "";
        JsonNode value = node.path(field);
        if (value.isMissingNode() || value.isNull()) return "";
        return value.asText("").trim();
    }
}
