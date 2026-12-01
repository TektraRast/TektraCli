package com.tektra.Backend.domain.movimentacao.dto;

import java.util.List;

public record MovimentacaoRequest(
        String rastreadorId,
        String tipoOperacao,
        String evento,
        String cliente,
        String veiculo,
        String placa,
        String instaladorId,
        Long kitId,
        String responsavel,
        String observacoes,
        String tipoContrato,
        Integer duracaoMeses,
        String dataInicioContrato,
        String dataFimContrato,
        Boolean equipamentoRecuperado,
        String estadoEquipamento,
        String acessoriosDevolvidos,
        Long agendamentoId,
        List<Long> acessoriosIds
) {}
