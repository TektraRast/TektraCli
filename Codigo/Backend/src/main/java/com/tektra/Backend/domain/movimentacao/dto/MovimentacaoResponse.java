package com.tektra.Backend.domain.movimentacao.dto;

import com.tektra.Backend.domain.movimentacao.Movimentacao;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

public record MovimentacaoResponse(
        Long id,
        String rastreadorId,
        String tipoOperacao,
        String evento,
        String cliente,
        String veiculo,
        String placa,
        String instaladorId,
        String instaladorNome,
        Long kitId,
        String kitNome,
        String responsavel,
        String observacoes,
        String dataOperacao,
        String tipoContrato,
        Integer duracaoMeses,
        String dataInicioContrato,
        String dataFimContrato,
        Boolean equipamentoRecuperado,
        String estadoEquipamento,
        String acessoriosDevolvidos,
        Long agendamentoId,
        Boolean pagamentoInstaladorRealizado,
        String pagamentoInstaladorEm,
        String pagamentoInstaladorPor,
        String createdBy,
        String updatedBy
) {
    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    public static MovimentacaoResponse from(Movimentacao m) {
        return new MovimentacaoResponse(
                m.getId(),
                m.getRastreador() != null ? m.getRastreador().getId() : null,
                m.getTipoOperacao() != null ? m.getTipoOperacao().name() : null,
                m.getEvento() != null ? m.getEvento().name() : null,
                m.getCliente(),
                m.getVeiculo(),
                m.getPlaca(),
                m.getInstalador() != null ? m.getInstalador().getId().toString() : null,
                m.getInstalador() != null ? m.getInstalador().getNomeCompleto() : null,
                m.getKit() != null ? m.getKit().getId() : null,
                m.getKit() != null ? m.getKit().getNome() : null,
                m.getResponsavel(),
                m.getObservacoes(),
                m.getDataOperacao() != null ? m.getDataOperacao().format(FORMATTER) : null,
                m.getTipoContrato() != null ? m.getTipoContrato().name() : null,
                m.getDuracaoMeses(),
                m.getDataInicioContrato() != null ? m.getDataInicioContrato().format(DATE_FORMATTER) : null,
                m.getDataFimContrato() != null ? m.getDataFimContrato().format(DATE_FORMATTER) : null,
                m.getEquipamentoRecuperado(),
                m.getEstadoEquipamento(),
                m.getAcessoriosDevolvidos(),
                m.getAgendamento() != null ? m.getAgendamento().getId() : null,
                Boolean.TRUE.equals(m.getPagamentoInstaladorRealizado()),
                m.getPagamentoInstaladorEm() != null ? m.getPagamentoInstaladorEm().format(FORMATTER) : null,
                m.getPagamentoInstaladorPor(),
                m.getCreatedBy(),
                m.getUpdatedBy()
        );
    }
}
