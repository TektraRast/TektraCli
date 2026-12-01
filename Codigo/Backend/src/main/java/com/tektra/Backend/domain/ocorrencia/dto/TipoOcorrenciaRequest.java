package com.tektra.Backend.domain.ocorrencia.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TipoOcorrenciaRequest(
        @NotBlank @Size(min = 3, max = 100) String nome
) {
}
