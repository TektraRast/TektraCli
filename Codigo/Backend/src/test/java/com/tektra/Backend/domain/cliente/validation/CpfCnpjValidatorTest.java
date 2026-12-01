package com.tektra.Backend.domain.cliente.validation;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CpfCnpjValidatorTest {

    private final CpfCnpjValidator validator = new CpfCnpjValidator();

    @Test
    void aceitaCpfECnpjComDigitoValido() {
        assertThat(validator.isValid("529.982.247-25", null)).isTrue();
        assertThat(validator.isValid("11.444.777/0001-61", null)).isTrue();
    }

    @Test
    void recusaDocumentoInvalido() {
        assertThat(validator.isValid("111.111.111-11", null)).isFalse();
        assertThat(validator.isValid("529.982.247-26", null)).isFalse();
        assertThat(validator.isValid("123", null)).isFalse();
    }

    @Test
    void campoVazioFicaParaOutraValidacao() {
        assertThat(validator.isValid(null, null)).isTrue();
        assertThat(validator.isValid("  ", null)).isTrue();
    }
}
