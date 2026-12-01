package com.tektra.Backend.domain.user.dto;

import com.tektra.Backend.domain.user.UserRole;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.List;

public record AtualizarUsuarioRequest(
        @NotBlank(message = "O nome é obrigatório")
        String name,

        @Pattern(regexp = "^$|^\\(?\\d{2}\\)?\\s?\\d{4,5}-?\\d{4}$", message = "Formato de telefone inválido")
        String telefone,

        @NotNull(message = "O tipo de usuário é obrigatório")
        UserRole role,

        List<String> permissoesTela
) {
}
