package com.tektra.Backend.domain.cliente.dto;

import com.tektra.Backend.domain.cliente.Cliente;

import java.time.LocalDateTime;
import java.util.UUID;

public record ClienteResponse(
        UUID id,
        String nome,
        String cpfCnpj,
        String telefone,
        String email,
        String cep,
        String endereco,
        String numero,
        String complemento,
        String bairro,
        String cidade,
        String estado,
        Boolean ativo,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        String createdBy,
        String updatedBy
) {
    public static ClienteResponse from(Cliente c) {
        return new ClienteResponse(
                c.getId(),
                c.getNome(),
                c.getCpfCnpj(),
                c.getTelefone(),
                c.getEmail(),
                c.getCep(),
                c.getEndereco(),
                c.getNumero(),
                c.getComplemento(),
                c.getBairro(),
                c.getCidade(),
                c.getEstado(),
                c.getAtivo(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                c.getCreatedBy(),
                c.getUpdatedBy()
        );
    }
}
