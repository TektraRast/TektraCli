package com.tektra.Backend.domain.equipamento.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ModeloRequest(
		@NotNull Long marcaId,
		@NotBlank @Size(max = 120) String nome,
		boolean ativo
) {
}

