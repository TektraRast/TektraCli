package com.tektra.Backend.domain.agendamento.dto;

import com.tektra.Backend.domain.agendamento.Agendamento;

import java.time.format.DateTimeFormatter;
import java.util.List;

public record AgendamentoResponse(
        Long id,
        String rastreadorId,
        Long acessorioId,
        List<Long> acessorioIds,
        Long kitId,
        String equipamentoTipo,
        String equipamentoNome,
        String instaladorId,
        String instaladorNome,
        String instaladorCidade,
        String cliente,
        String tipoAgendamento,
        String status,
        String dataAgendamento,
        String horarioInicio,
        String observacoes,
        String userId,
        String userName,
        String createdAt,
        String updatedAt
) {
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE;
    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter DATE_TIME_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    public static AgendamentoResponse from(Agendamento agendamento) {
        String equipamentoNome = null;
        String equipamentoTipo = null;
        boolean possuiAcessoriosKit = agendamento.getAcessoriosKit() != null && !agendamento.getAcessoriosKit().isEmpty();
        boolean possuiVariosEquipamentos = possuiAcessoriosKit
                && (agendamento.getRastreador() != null || agendamento.getAcessoriosKit().size() > 1);

        if (agendamento.getKit() != null || possuiVariosEquipamentos) {
            equipamentoNome = agendamento.getKit() != null ? agendamento.getKit().getNome() : "Kit";
            equipamentoTipo = "Kits";
        } else if (agendamento.getRastreador() != null) {
            String marca = agendamento.getRastreador().getMarca() != null ? agendamento.getRastreador().getMarca() : "";
            String modelo = agendamento.getRastreador().getModelo() != null ? agendamento.getRastreador().getModelo() : "";
            equipamentoNome = (marca + " " + modelo).trim();
            equipamentoTipo = "Rastreadores";
        } else if (agendamento.getAcessorio() != null) {
            String tipo = agendamento.getAcessorio().getTipoAcessorio() != null
                    && agendamento.getAcessorio().getTipoAcessorio().getNome() != null
                    ? agendamento.getAcessorio().getTipoAcessorio().getNome()
                    : "";
            String nome = agendamento.getAcessorio().getNome() != null ? agendamento.getAcessorio().getNome() : "";
            String identificador = agendamento.getAcessorio().getIdentificador() != null ? agendamento.getAcessorio().getIdentificador() : "";
            equipamentoNome = primeiroTexto(tipo, nome, identificador, "Acessório");
            equipamentoTipo = "Acessórios";
        }

        return new AgendamentoResponse(
                agendamento.getId(),
                agendamento.getRastreador() != null ? agendamento.getRastreador().getId() : null,
                agendamento.getAcessorio() != null ? agendamento.getAcessorio().getId() : null,
                agendamento.getAcessoriosKit() != null
                        ? agendamento.getAcessoriosKit().stream().map((acessorio) -> acessorio.getId()).toList()
                        : List.of(),
                agendamento.getKit() != null ? agendamento.getKit().getId() : null,
                equipamentoTipo,
                equipamentoNome != null && !equipamentoNome.isBlank() ? equipamentoNome : null,
                agendamento.getInstalador() != null ? agendamento.getInstalador().getId().toString() : null,
                agendamento.getInstalador() != null ? agendamento.getInstalador().getNomeCompleto() : null,
                agendamento.getInstalador() != null ? agendamento.getInstalador().getCidade() : null,
                agendamento.getCliente(),
                agendamento.getTipoAgendamento() != null ? agendamento.getTipoAgendamento().name() : null,
                agendamento.getStatus() != null ? agendamento.getStatus().name() : null,
                agendamento.getDataAgendamento() != null ? agendamento.getDataAgendamento().format(DATE_FORMATTER) : null,
                agendamento.getHorarioInicio() != null ? agendamento.getHorarioInicio().format(TIME_FORMATTER) : null,
                agendamento.getObservacoes(),
                agendamento.getUser() != null ? agendamento.getUser().getId().toString() : null,
                agendamento.getUser() != null ? agendamento.getUser().getName() : null,
                agendamento.getCreatedAt() != null ? agendamento.getCreatedAt().format(DATE_TIME_FORMATTER) : null,
                agendamento.getUpdatedAt() != null ? agendamento.getUpdatedAt().format(DATE_TIME_FORMATTER) : null
        );
    }

    private static String primeiroTexto(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return null;
    }
}
