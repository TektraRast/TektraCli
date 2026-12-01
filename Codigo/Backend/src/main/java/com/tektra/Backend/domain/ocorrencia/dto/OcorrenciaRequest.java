package com.tektra.Backend.domain.ocorrencia.dto;

public record OcorrenciaRequest(
        String veiculoPlaca,
        String responsavel,
        String instalador,
        String status,
        String tipo,
        String descricao,
        String rastreadorId
) {}