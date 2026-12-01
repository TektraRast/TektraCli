package com.tektra.Backend.domain.acessorio.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TipoAcessorioRequest(
		@NotBlank @Size(max = 120) String nome,
		boolean ativo
) {
}
