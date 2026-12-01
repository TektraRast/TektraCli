package com.tektra.Backend.domain.equipamento.dto;

import com.tektra.Backend.domain.equipamento.kit.KitItem;

public record KitItemResponse(
		Long id,
		String tipoItem,
		String referenciaId,
		String nomeExibicao
) {
	public static KitItemResponse from(KitItem item) {
		return new KitItemResponse(
				item.getId(),
				item.getTipoItem().name(),
				item.getReferenciaId(),
				item.getNomeExibicao()
		);
	}
}

