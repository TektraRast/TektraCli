package com.tektra.Backend.domain.equipamento.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record KitItemRequest(
		@NotBlank
		@Pattern(regexp = "RASTREADOR|ACESSORIO")
		String tipoItem,
		@NotBlank
		@Size(max = 80)
		String referenciaId,
		@NotBlank
		@Size(max = 255)
		String nomeExibicao
) {
}

