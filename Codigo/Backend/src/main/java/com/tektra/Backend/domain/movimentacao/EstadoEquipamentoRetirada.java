package com.tektra.Backend.domain.movimentacao;

public enum EstadoEquipamentoRetirada {
    BOM_ESTADO,
    PRECISA_MANUTENCAO,
    DANIFICADO;

    public static EstadoEquipamentoRetirada from(String valor) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        try {
            return EstadoEquipamentoRetirada.valueOf(valor.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
