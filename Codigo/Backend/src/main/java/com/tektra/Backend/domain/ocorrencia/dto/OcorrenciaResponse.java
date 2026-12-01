package com.tektra.Backend.domain.ocorrencia.dto;

import java.time.LocalDate;

public record OcorrenciaResponse(
        Long id,
        String veiculoPlaca,
        LocalDate data,
        String responsavel,
        String instalador,
        String status,
        String tipo,
        String descricao,
        String rastreadorId,
        Long movimentacaoId,
        Boolean equipamentoRecuperado
) {}