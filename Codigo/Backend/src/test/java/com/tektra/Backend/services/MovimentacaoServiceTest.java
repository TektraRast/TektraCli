package com.tektra.Backend.services;

import com.tektra.Backend.domain.movimentacao.Movimentacao;
import com.tektra.Backend.domain.movimentacao.dto.MovimentacaoRequest;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.rastreador.StatusRastreador;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.AgendamentoRepository;
import com.tektra.Backend.repositories.InstaladorRepository;
import com.tektra.Backend.repositories.KitRepository;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class MovimentacaoServiceTest {

    @AfterEach
    void limpar() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void atualizarGravaUpdatedByDoUsuarioDaSessao() {
        User usuario = new User("ana.admin", "Ana", "senha", UserRole.ADMIN);
        usuario.setId(UUID.randomUUID());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities())
        );

        Rastreador rastreador = new Rastreador();
        rastreador.setId("R1");
        rastreador.setStatus(StatusRastreador.EM_USO);

        Movimentacao mov = new Movimentacao();
        mov.setId(1L);
        mov.setRastreador(rastreador);

        MovimentacaoRepository movimentacoes = mock(MovimentacaoRepository.class);
        RastreadorRepository rastreadores = mock(RastreadorRepository.class);
        AgendamentoRepository agendamentos = mock(AgendamentoRepository.class);
        when(movimentacoes.findById(1L)).thenReturn(Optional.of(mov));
        when(rastreadores.findById("R1")).thenReturn(Optional.of(rastreador));
        when(movimentacoes.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(rastreadores.save(any())).thenAnswer(invocation -> invocation.getArgument(0));
        when(movimentacoes.findFirstByRastreadorIdOrderByDataOperacaoDescIdDesc(any())).thenReturn(Optional.of(mov));
        when(agendamentos.findFirstByRastreadorIdAndTipoAgendamentoAndStatusOrderByDataAgendamentoAscHorarioInicioAsc(
                any(), any(), any()
        )).thenReturn(Optional.empty());

        MovimentacaoService service = new MovimentacaoService(
                movimentacoes,
                rastreadores,
                mock(InstaladorRepository.class),
                mock(KitRepository.class),
                mock(AcessorioRepository.class),
                agendamentos,
                mock(OcorrenciaService.class),
                mock(AlertaService.class),
                mock(ContratoService.class)
        );

        var resposta = service.atualizar(1L, new MovimentacaoRequest(
                "R1",
                "COMODATO",
                "TRANSFERENCIA",
                "Cliente",
                null, null, null, null, null, null, null, null, null, null, null, null, null, null, null
        ));

        assertThat(mov.getUpdatedBy()).isEqualTo("ana.admin");
        assertThat(resposta.updatedBy()).isEqualTo("ana.admin");
    }
}
