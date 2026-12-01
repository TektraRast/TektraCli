package com.tektra.Backend.domain.equipamento.dto;

import java.util.List;

public record TipoAcessorioResumoResponse(
		Long tipoId,
		String tipoNome,
		boolean ativo,
		long totalCadastros,
		List<String> cadastrosPadrao
) {
}

