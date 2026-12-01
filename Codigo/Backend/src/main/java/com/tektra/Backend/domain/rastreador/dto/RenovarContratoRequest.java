package com.tektra.Backend.domain.rastreador.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record RenovarContratoRequest(
        @NotNull
        @Min(1)
        @Max(120)
        Integer duracaoMeses
) {}
