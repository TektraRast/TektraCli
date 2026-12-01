package com.tektra.Backend.domain.acessorio.dto;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.Categoria;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;

public record AcessorioDetalheResponse(
        Long id,
        String categoria,
        String tipo,
        String identificador,
        String nome,
        String marca,
        String modelo,
        String operadora,
        String numeroTelefone,
        String iccid,
        String observacao,
        String status,
        String rastreadorVinculado
) {
    public static AcessorioDetalheResponse from(Acessorio a) {
        String tipo = null;
        if (a.getTipoAcessorio() != null) {
            tipo = a.getTipoAcessorio().getNome();
        } else if (a.getCategoria() == Categoria.CHIP) {
            tipo = "Chip";
        }

        return new AcessorioDetalheResponse(
                a.getId(),
                a.getCategoria() != null ? a.getCategoria().name() : null,
                tipo,
                a.getIdentificador(),
                a.getNome(),
                a.getMarca(),
                a.getModelo(),
                a.getOperadora(),
                a.getNumeroTelefone(),
                a.getIccid(),
                a.getObservacao(),
                a.getStatus() != null ? a.getStatus().name() : StatusAcessorio.EM_ESTOQUE.name(),
                a.getRastreadorVinculado()
        );
    }
}
