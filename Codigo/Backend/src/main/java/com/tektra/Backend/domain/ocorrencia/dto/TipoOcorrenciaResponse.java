package com.tektra.Backend.domain.ocorrencia.dto;

import com.tektra.Backend.domain.ocorrencia.Tipo;

public record TipoOcorrenciaResponse(Long id, String nome) {

    public static TipoOcorrenciaResponse from(Tipo tipo) {
        return new TipoOcorrenciaResponse(tipo.getId(), tipo.getNome());
    }
}
