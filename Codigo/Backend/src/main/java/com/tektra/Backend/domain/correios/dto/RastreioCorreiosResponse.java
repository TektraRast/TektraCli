package com.tektra.Backend.domain.correios.dto;

import java.util.List;

public record RastreioCorreiosResponse(
        String status,
        String local,
        String dataEntrega,
        String ultimaAtualizacao,
        List<EventoRastreioItem> eventos,
        String linkDetalhes,
        String mensagem
) {
    public record EventoRastreioItem(String dataHora, String descricao, String local) {
    }

    public static RastreioCorreiosResponse indisponivel(String mensagem) {
        return new RastreioCorreiosResponse(
                "Problema",
                mensagem,
                "",
                "",
                List.of(),
                "",
                mensagem
        );
    }
}
