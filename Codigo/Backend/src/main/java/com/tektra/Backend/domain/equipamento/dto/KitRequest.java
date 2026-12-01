package com.tektra.Backend.domain.equipamento.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.List;

public record KitRequest(
		@NotBlank
		@Size(max = 120)
		String nome,
		@Size(max = 255)
		String descricao,
		boolean ativo,
		@NotEmpty
		List<@Valid KitItemRequest> itens
) {
}

