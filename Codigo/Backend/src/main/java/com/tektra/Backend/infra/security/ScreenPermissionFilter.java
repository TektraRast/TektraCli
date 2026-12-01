package com.tektra.Backend.infra.security;

import com.tektra.Backend.domain.user.ScreenPermission;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

/**
 * Enforce screen permissions stored in {@code user_screen_permissions} for API routes.
 * ADMIN bypasses all checks. Unauthenticated requests are handled by Spring Security.
 */
@Component
public class ScreenPermissionFilter extends OncePerRequestFilter {

    @Autowired
    private UserRepository userRepository;

    private record PathRule(String prefix, ScreenPermission permission) {}

    private static final List<PathRule> RULES = List.of(
            new PathRule("/api/chat", ScreenPermission.CHAT),
            new PathRule("/rastreadores", ScreenPermission.RASTREADORES),
            new PathRule("/acessorios", ScreenPermission.ACESSORIOS),
            new PathRule("/tipos-acessorio", ScreenPermission.ACESSORIOS),
            new PathRule("/equipamentos/gerenciar", ScreenPermission.EQUIPAMENTOS_GERENCIAR),
            new PathRule("/equipamentos/opcoes", ScreenPermission.EQUIPAMENTOS_GERENCIAR),
            new PathRule("/movimentacoes", ScreenPermission.MOVIMENTACOES),
            new PathRule("/agendamentos", ScreenPermission.AGENDAMENTOS),
            new PathRule("/correios", ScreenPermission.CORREIOS),
            new PathRule("/api/instaladores", ScreenPermission.INSTALADORES),
            new PathRule("/api/clientes", ScreenPermission.CLIENTES),
            new PathRule("/alertas", ScreenPermission.ALERTAS),
            new PathRule("/ocorrencias", ScreenPermission.OCORRENCIAS),
            new PathRule("/tipos-ocorrencia", ScreenPermission.OCORRENCIAS)
    );

    private static final List<PathRule> SORTED_RULES = RULES.stream()
            .sorted(Comparator.comparingInt((PathRule r) -> r.prefix().length()).reversed())
            .toList();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = normalizePath(request.getRequestURI());
        if (path.startsWith("/auth/")) {
            return true;
        }
        if (path.equals("/health") || path.equals("/api/health")) {
            return true;
        }
        if (path.equals("/api/users/me") || path.equals("/api/users/me/password")) {
            return true;
        }
        if (path.startsWith("/v3/api-docs") || path.startsWith("/swagger-ui")) {
            return true;
        }
        if (path.startsWith("/api/users")) {
            return true;
        }
        return HttpMethod.OPTIONS.matches(request.getMethod());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            filterChain.doFilter(request, response);
            return;
        }

        User user = resolveUser(authentication);
        if (user == null) {
            filterChain.doFilter(request, response);
            return;
        }

        if (user.getRole() == UserRole.ADMIN) {
            filterChain.doFilter(request, response);
            return;
        }

        String path = normalizePath(request.getRequestURI());
        ScreenPermission required = resolvePermission(path);
        if (required == null) {
            filterChain.doFilter(request, response);
            return;
        }

        Set<String> allowed = user.getScreenPermissions();
        if (allowed != null && allowed.contains(required.getKey())) {
            filterChain.doFilter(request, response);
            return;
        }

        if (HttpMethod.GET.matches(request.getMethod())
                && allowed != null
                && allowed.contains(ScreenPermission.AGENDAMENTOS.getKey())
                && isLeituraDependenciaAgendamentos(path)) {
            filterChain.doFilter(request, response);
            return;
        }

        if (!response.isCommitted()) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"message\":\"Acesso negado a este recurso.\"}");
        }
    }

    private User resolveUser(Authentication authentication) {
        if (authentication.getPrincipal() instanceof User principal) {
            return principal;
        }
        String login = authentication.getName();
        if (login == null || login.isBlank()) {
            return null;
        }
        if (userRepository.findByLogin(login) instanceof User loaded) {
            return loaded;
        }
        return null;
    }

    private static String normalizePath(String uri) {
        if (uri == null || uri.isBlank()) {
            return "/";
        }
        int query = uri.indexOf('?');
        return query >= 0 ? uri.substring(0, query) : uri;
    }

    private static ScreenPermission resolvePermission(String path) {
        for (PathRule rule : SORTED_RULES) {
            String prefix = rule.prefix();
            if (path.equals(prefix) || path.startsWith(prefix + "/")) {
                return rule.permission();
            }
        }
        return null;
    }

    /** Leituras necessárias para montar o formulário de agendamento sem liberar as telas inteiras. */
    private static boolean isLeituraDependenciaAgendamentos(String path) {
        return path.startsWith("/rastreadores")
                || path.startsWith("/movimentacoes")
                || path.startsWith("/equipamentos/gerenciar")
                || path.startsWith("/equipamentos/opcoes")
                || path.startsWith("/tipos-acessorio");
    }
}
