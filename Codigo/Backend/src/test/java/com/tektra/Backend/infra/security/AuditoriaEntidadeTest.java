package com.tektra.Backend.infra.security;

import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class AuditoriaEntidadeTest {

    private final AuditoriaEntidade auditoria = new AuditoriaEntidade();

    @AfterEach
    void limpar() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void gravaLoginNaCriacaoENaAlteracao() {
        User usuario = new User("ana.admin", "Ana", "senha", UserRole.ADMIN);
        usuario.setId(UUID.randomUUID());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities())
        );

        Cliente cliente = new Cliente();
        Rastreador rastreador = new Rastreador();
        rastreador.setUpdatedBy("antigo");
        Movimentacao movimentacao = new Movimentacao();

        auditoria.aoCriar(cliente);
        auditoria.aoAtualizar(rastreador);
        auditoria.aoCriar(movimentacao);

        assertThat(cliente.getCreatedBy()).isEqualTo("ana.admin");
        assertThat(cliente.getUpdatedBy()).isEqualTo("ana.admin");
        assertThat(rastreador.getUpdatedBy()).isEqualTo("ana.admin");
        assertThat(movimentacao.getCreatedBy()).isEqualTo("ana.admin");
    }

    @Test
    void semSessaoNaoApagaCarimboExistente() {
        Rastreador rastreador = new Rastreador();
        rastreador.setCreatedBy("seed");
        rastreador.setUpdatedBy("seed");

        auditoria.aoCriar(rastreador);
        auditoria.aoAtualizar(rastreador);

        assertThat(rastreador.getCreatedBy()).isEqualTo("seed");
        assertThat(rastreador.getUpdatedBy()).isEqualTo("seed");
    }
}
