package com.tektra.Backend.domain.equipamento.dto;

import java.util.List;

/** Marcas + modelos para selects (ex.: acessório genérico). */
public record CatalogoAcessorioResponse(
		List<MarcaResponse> marcas,
		List<ModeloResponse> modelos
) {
}
