package com.tektra.Backend.domain.equipamento.dto;

import com.tektra.Backend.domain.equipamento.Marca;

public record MarcaResponse(Long id, String nome, boolean ativo) {
	public static MarcaResponse from(Marca e) {
		return new MarcaResponse(e.getId(), e.getNome(), e.isAtivo());
	}
}

