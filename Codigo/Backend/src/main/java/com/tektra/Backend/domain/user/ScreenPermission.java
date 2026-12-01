package com.tektra.Backend.domain.user;

import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Telas do sistema que podem ser liberadas para funcionários (role USER).
 */
public enum ScreenPermission {
    DASHBOARD("dashboard"),
    CHAT("chat"),
    RASTREADORES("rastreadores"),
    ACESSORIOS("acessorios"),
    EQUIPAMENTOS_GERENCIAR("equipamentos_gerenciar"),
    MOVIMENTACOES("movimentacoes"),
    AGENDAMENTOS("agendamentos"),
    CORREIOS("correios"),
    INSTALADORES("instaladores"),
    CLIENTES("clientes"),
    ALERTAS("alertas"),
    OCORRENCIAS("ocorrencias"),
    MONITORAMENTO("monitoramento");

    private final String key;

    ScreenPermission(String key) {
        this.key = key;
    }

    public String getKey() {
        return key;
    }

    public static boolean isValidKey(String key) {
        if (key == null || key.isBlank()) {
            return false;
        }
        return Arrays.stream(values()).anyMatch(p -> p.key.equals(key));
    }

    public static List<String> allKeys() {
        return Arrays.stream(values()).map(ScreenPermission::getKey).toList();
    }

    public static Set<String> normalizeKeys(List<String> keys) {
        if (keys == null) {
            return Set.of();
        }
        return keys.stream()
                .filter(k -> k != null && !k.isBlank())
                .map(String::trim)
                .filter(ScreenPermission::isValidKey)
                .collect(Collectors.toSet());
    }
}
