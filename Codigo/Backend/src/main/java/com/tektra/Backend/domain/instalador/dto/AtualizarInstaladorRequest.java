package com.tektra.Backend.domain.instalador.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record AtualizarInstaladorRequest(

        @NotBlank(message = "Nome completo é obrigatório")
        @Size(max = 150, message = "Nome completo deve ter no máximo 150 caracteres")
        String nomeCompleto,

        @NotBlank(message = "Telefone é obrigatório")
        @Size(max = 20, message = "Telefone deve ter no máximo 20 caracteres")
        String telefone,

        @Email(message = "E-mail inválido")
        @Size(max = 150, message = "E-mail deve ter no máximo 150 caracteres")
        String email,

        @NotBlank(message = "CEP é obrigatório")
        @Pattern(regexp = "^\\d{5}-\\d{3}$", message = "CEP deve estar no formato 00000-000")
        String cep,

        @NotBlank(message = "Endereço é obrigatório")
        @Size(max = 200, message = "Endereço deve ter no máximo 200 caracteres")
        String endereco,

        @NotBlank(message = "Número é obrigatório")
        @Size(max = 10, message = "Número deve ter no máximo 10 caracteres")
        String numero,

        @Size(max = 100, message = "Complemento deve ter no máximo 100 caracteres")
        String complemento,

        @NotBlank(message = "Bairro é obrigatório")
        @Size(max = 100, message = "Bairro deve ter no máximo 100 caracteres")
        String bairro,

        @NotBlank(message = "Cidade é obrigatória")
        @Size(max = 100, message = "Cidade deve ter no máximo 100 caracteres")
        String cidade,

        @NotBlank(message = "Estado é obrigatório")
        @Pattern(regexp = "^[A-Z]{2}$", message = "Estado deve ter 2 letras maiúsculas")
        String estado,

        @NotNull(message = "Valor de instalação é obrigatório")
        @DecimalMin(value = "0.00", message = "Valor de instalação deve ser maior ou igual a zero")
        BigDecimal valorInstalacao,

        @NotNull(message = "Valor de manutenção é obrigatório")
        @DecimalMin(value = "0.00", message = "Valor de manutenção deve ser maior ou igual a zero")
        BigDecimal valorManutencao,

        @NotNull(message = "Valor de retirada é obrigatório")
        @DecimalMin(value = "0.00", message = "Valor de retirada deve ser maior ou igual a zero")
        BigDecimal valorRetirada,

        String observacoes,

        @NotNull(message = "Status ativo é obrigatório")
        Boolean ativo
) {
}
