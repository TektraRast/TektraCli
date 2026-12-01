package com.tektra.Backend.infra.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

/**
 * Falha o startup se JWT_SECRET não foi definido. O valor não entra na mensagem.
 */
@Configuration
public class JwtSecretObrigatorio {

    public JwtSecretObrigatorio(@Value("${api.security.token.secret:}") String secret) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                    "A variável JWT_SECRET não está definida. "
                            + "Coloque JWT_SECRET em Codigo/Backend/.env e reinicie o backend."
            );
        }
    }
}
