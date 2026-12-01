package com.tektra.Backend.domain.equipamento.dto;

import com.tektra.Backend.domain.equipamento.Modelo;

public record ModeloResponse(
		Long id,
		String nome,
		boolean ativo,
		Long marcaId,
		String marcaNome
) {
	public static ModeloResponse from(Modelo e) {
		return new ModeloResponse(
				e.getId(),
				e.getNome(),
				e.isAtivo(),
				e.getMarca() != null ? e.getMarca().getId() : null,
				e.getMarca() != null ? e.getMarca().getNome() : null
		);
	}
}

