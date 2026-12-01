package com.tektra.Backend.infra.security;

import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.rastreador.Rastreador;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;

/**
 * Um único callback por evento, como o Hibernate exige.
 * Sem usuário logado, não apaga um carimbo que o seed já tenha colocado.
 */
public class AuditoriaEntidade {

    @PrePersist
    public void aoCriar(Object entidade) {
        if (entidade instanceof Cliente cliente) {
            aplicarCriacao(cliente.getCreatedBy(), cliente.getUpdatedBy(), cliente::setCreatedBy, cliente::setUpdatedBy);
        } else if (entidade instanceof Rastreador rastreador) {
            aplicarCriacao(rastreador.getCreatedBy(), rastreador.getUpdatedBy(), rastreador::setCreatedBy, rastreador::setUpdatedBy);
        } else if (entidade instanceof Movimentacao movimentacao) {
            aplicarCriacao(
                    movimentacao.getCreatedBy(),
                    movimentacao.getUpdatedBy(),
                    movimentacao::setCreatedBy,
                    movimentacao::setUpdatedBy
            );
        }
    }

    @PreUpdate
    public void aoAtualizar(Object entidade) {
        if (entidade instanceof Cliente cliente) {
            aplicarAtualizacao(cliente::setUpdatedBy);
        } else if (entidade instanceof Rastreador rastreador) {
            aplicarAtualizacao(rastreador::setUpdatedBy);
        } else if (entidade instanceof Movimentacao movimentacao) {
            aplicarAtualizacao(movimentacao::setUpdatedBy);
        }
    }

    private static void aplicarCriacao(
            String createdBy,
            String updatedBy,
            java.util.function.Consumer<String> setCreatedBy,
            java.util.function.Consumer<String> setUpdatedBy
    ) {
        String quem = AuditoriaSessao.loginOuNome();
        if (quem != null) {
            if (emBranco(createdBy)) {
                setCreatedBy.accept(quem);
            }
            setUpdatedBy.accept(quem);
            return;
        }
        if (emBranco(createdBy)) {
            setCreatedBy.accept("Sistema");
        }
        if (emBranco(updatedBy)) {
            setUpdatedBy.accept("Sistema");
        }
    }

    private static void aplicarAtualizacao(java.util.function.Consumer<String> setUpdatedBy) {
        String quem = AuditoriaSessao.loginOuNome();
        if (quem != null) {
            setUpdatedBy.accept(quem);
        }
    }

    private static boolean emBranco(String valor) {
        return valor == null || valor.isBlank();
    }
}
