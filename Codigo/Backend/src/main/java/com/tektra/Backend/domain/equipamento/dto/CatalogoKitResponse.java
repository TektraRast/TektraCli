package com.tektra.Backend.domain.equipamento.dto;

import java.util.List;

public record CatalogoKitResponse(
		List<CatalogoKitOpcaoResponse> marcas,
		List<CatalogoKitOpcaoResponse> modelos,
		List<CatalogoKitOpcaoResponse> tiposAcessorio
) {
}

