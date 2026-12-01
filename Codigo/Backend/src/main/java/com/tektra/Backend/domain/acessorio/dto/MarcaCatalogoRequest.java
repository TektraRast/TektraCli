package com.tektra.Backend.domain.acessorio.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Marca no fluxo de acessórios; {@code ativo} opcional (padrão true). */
public record MarcaCatalogoRequest(
		@NotBlank @Size(max = 120) String nome,
		Boolean ativo
) {
	public boolean resolveAtivo() {
		return ativo == null || ativo;
	}
}
