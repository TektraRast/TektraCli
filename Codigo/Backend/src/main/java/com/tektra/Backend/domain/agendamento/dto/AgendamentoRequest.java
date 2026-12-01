package com.tektra.Backend.domain.agendamento.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record AgendamentoRequest(
        String rastreadorId,

        Long acessorioId,

        List<Long> acessorioIds,

        Long kitId,

        @NotBlank(message = "instaladorId é obrigatório.")
        String instaladorId,

        @NotBlank(message = "cliente é obrigatório.")
        String cliente,

        @NotBlank(message = "tipoAgendamento é obrigatório.")
        String tipoAgendamento,

        @NotBlank(message = "dataAgendamento é obrigatória.")
        String dataAgendamento,

        @NotBlank(message = "horarioInicio é obrigatório.")
        String horarioInicio,

        String status,

        String observacoes
) {}
