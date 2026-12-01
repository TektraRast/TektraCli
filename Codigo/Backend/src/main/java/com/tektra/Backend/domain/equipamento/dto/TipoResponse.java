package com.tektra.Backend.domain.equipamento.dto;

import com.tektra.Backend.domain.equipamento.Tipo;

public record TipoResponse(Long id, String nome, boolean ativo) {
	public static TipoResponse from(Tipo e) {
		return new TipoResponse(e.getId(), e.getNome(), e.isAtivo());
	}
}

