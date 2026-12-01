package com.tektra.Backend.domain.instalador.dto;

import com.tektra.Backend.domain.instalador.Instalador;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record InstaladorResponse(
        UUID id,
        String nomeCompleto,
        String telefone,
        String email,
        String cep,
        String endereco,
        String numero,
        String complemento,
        String bairro,
        String cidade,
        String estado,
        String localizacaoCompleta,
        BigDecimal valorInstalacao,
        BigDecimal valorManutencao,
        BigDecimal valorRetirada,
        String observacoes,
        Boolean ativo,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        long pagamentosEmAberto
) {
    public static InstaladorResponse from(Instalador instalador) {
        return from(instalador, 0L);
    }

    public static InstaladorResponse from(Instalador instalador, long pagamentosEmAberto) {
        String localizacaoCompleta = String.format("%s, %s - %s, %s - %s, %s",
                instalador.getEndereco(),
                instalador.getNumero(),
                instalador.getBairro(),
                instalador.getCidade(),
                instalador.getEstado(),
                instalador.getCep());

        return new InstaladorResponse(
                instalador.getId(),
                instalador.getNomeCompleto(),
                instalador.getTelefone(),
                instalador.getEmail(),
                instalador.getCep(),
                instalador.getEndereco(),
                instalador.getNumero(),
                instalador.getComplemento(),
                instalador.getBairro(),
                instalador.getCidade(),
                instalador.getEstado(),
                localizacaoCompleta,
                instalador.getValorInstalacao(),
                instalador.getValorManutencao(),
                instalador.getValorRetirada(),
                instalador.getObservacoes(),
                instalador.getAtivo(),
                instalador.getCreatedAt(),
                instalador.getUpdatedAt(),
                pagamentosEmAberto
        );
    }
}
