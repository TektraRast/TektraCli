package com.tektra.Backend.domain.rastreador.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RastreadorRequest(
    @NotBlank @Size(max = 50) String id,
    @Size(max = 120) String marca,
    @Size(max = 120) String modelo,
    @Size(max = 20) String dataEntrada,
    @Size(max = 10) String configurado,
    String observacao
) {
}