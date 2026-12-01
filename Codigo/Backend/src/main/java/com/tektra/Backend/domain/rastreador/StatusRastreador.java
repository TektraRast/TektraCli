package com.tektra.Backend.domain.rastreador;

public enum StatusRastreador {
    DISPONIVEL,
    EM_USO,
    EM_MANUTENCAO,
    PRECISA_MANUTENCAO,
    DANIFICADO,
    AGUARDANDO_RETIRADA,
    RETIRADA_AGENDADA,
    CONTRATO_VENCIDO,
    NAO_RECUPERADO
}
