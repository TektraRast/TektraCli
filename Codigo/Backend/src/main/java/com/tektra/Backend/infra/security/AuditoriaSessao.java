package com.tektra.Backend.infra.security;

import com.tektra.Backend.domain.user.User;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * Identifica o usuário da sessão para carimbo de alteração. Não abre conexão extra.
 */
public final class AuditoriaSessao {

    private AuditoriaSessao() {
    }

    public static String loginOuNome() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User user) {
            if (user.getLogin() != null && !user.getLogin().isBlank()) {
                return user.getLogin();
            }
            if (user.getName() != null && !user.getName().isBlank()) {
                return user.getName();
            }
        }
        return null;
    }

    public static String loginOuSistema() {
        String atual = loginOuNome();
        return atual == null ? "Sistema" : atual;
    }
}
