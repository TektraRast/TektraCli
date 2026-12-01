package com.tektra.Backend.domain.user.dto;

import com.tektra.Backend.domain.user.ScreenPermission;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public record UsuarioListaResponse(
        UUID id,
        String name,
        String email,
        String telefone,
        LocalDateTime createdAt,
        UserRole role,
        List<String> permissoesTela
) {
    public static UsuarioListaResponse from(User user) {
        List<String> permissoes = user.getRole() == UserRole.ADMIN
                ? ScreenPermission.allKeys()
                : user.getScreenPermissions().stream().sorted(Comparator.naturalOrder()).toList();
        return new UsuarioListaResponse(
                user.getId(),
                user.getName(),
                user.getLogin(),
                user.getTelefone(),
                user.getCreatedAt(),
                user.getRole(),
                permissoes
        );
    }
}
