package com.tektra.Backend.domain.acessorio.dto;

import com.tektra.Backend.domain.equipamento.Tipo;

public record TipoAcessorioResponse(Long id, String nome, boolean ativo) {

	public static TipoAcessorioResponse from(Tipo e) {
		return new TipoAcessorioResponse(e.getId(), e.getNome(), e.isAtivo());
	}
}
