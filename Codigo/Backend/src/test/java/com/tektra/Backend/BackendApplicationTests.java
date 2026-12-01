package com.tektra.Backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Não sobe o contexto Spring. O boot completo apontaria para o Postgres configurado na máquina.
 */
class BackendApplicationTests {

    @Test
    void aplicacaoContinuaSendoSpringBoot() {
        assertThat(BackendApplication.class.getAnnotation(SpringBootApplication.class)).isNotNull();
    }
}
