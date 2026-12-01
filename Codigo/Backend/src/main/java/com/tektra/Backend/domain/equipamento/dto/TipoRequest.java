package com.tektra.Backend.domain.equipamento.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TipoRequest(
		@NotBlank @Size(max = 120) String nome,
		boolean ativo
) {
}

