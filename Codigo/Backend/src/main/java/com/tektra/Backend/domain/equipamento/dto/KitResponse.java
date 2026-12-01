package com.tektra.Backend.domain.equipamento.dto;

import com.tektra.Backend.domain.equipamento.kit.Kit;

import java.util.List;

public record KitResponse(
		Long id,
		String nome,
		String descricao,
		boolean ativo,
		List<KitItemResponse> itens
) {
	public static KitResponse from(Kit kit, List<KitItemResponse> itens) {
		return new KitResponse(
				kit.getId(),
				kit.getNome(),
				kit.getDescricao(),
				kit.isAtivo(),
				itens
		);
	}
}

