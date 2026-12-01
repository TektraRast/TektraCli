package com.tektra.Backend.domain.cliente.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

/**
 * Mesma regra de dígito do modal de cliente no frontend.
 */
public class CpfCnpjValidator implements ConstraintValidator<CpfCnpjValido, String> {

    private static final int[] PESOS_CNPJ_1 = {5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};
    private static final int[] PESOS_CNPJ_2 = {6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2};

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }
        String mascarado = value.trim();
        if (!mascarado.matches("^(\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}|\\d{2}\\.\\d{3}\\.\\d{3}/\\d{4}-\\d{2})$")) {
            return false;
        }
        String digitos = mascarado.replaceAll("\\D", "");
        if (digitos.length() == 11) {
            return cpfValido(digitos);
        }
        if (digitos.length() == 14) {
            return cnpjValido(digitos);
        }
        return false;
    }

    private static boolean cpfValido(String n) {
        if (n.chars().distinct().count() == 1) {
            return false;
        }
        return digitoCpf(n, 9) == n.charAt(9) - '0' && digitoCpf(n, 10) == n.charAt(10) - '0';
    }

    private static int digitoCpf(String n, int len) {
        int soma = 0;
        for (int i = 0; i < len; i++) {
            soma += (n.charAt(i) - '0') * (len + 1 - i);
        }
        int resto = (soma * 10) % 11;
        return resto == 10 ? 0 : resto;
    }

    private static boolean cnpjValido(String n) {
        if (n.chars().distinct().count() == 1) {
            return false;
        }
        return digitoCnpj(n, PESOS_CNPJ_1) == n.charAt(12) - '0'
                && digitoCnpj(n, PESOS_CNPJ_2) == n.charAt(13) - '0';
    }

    private static int digitoCnpj(String n, int[] pesos) {
        int soma = 0;
        for (int i = 0; i < pesos.length; i++) {
            soma += (n.charAt(i) - '0') * pesos[i];
        }
        int resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    }
}
