package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.domain.cliente.ClienteRepository;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ClienteControllerTest {

    @AfterEach
    void limpar() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void atualizarGravaUpdatedByDoUsuarioDaSessao() throws Exception {
        User usuario = new User("ana.admin", "Ana", "senha", UserRole.ADMIN);
        usuario.setId(UUID.randomUUID());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, usuario.getAuthorities())
        );

        UUID id = UUID.randomUUID();
        Cliente cliente = new Cliente();
        cliente.setId(id);
        cliente.setNome("Antigo");

        ClienteRepository repository = mock(ClienteRepository.class);
        when(repository.findById(id)).thenReturn(Optional.of(cliente));
        when(repository.existsByCpfCnpjAndIdNot(any(), any())).thenReturn(false);
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        MockMvc mvc = MockMvcBuilders.standaloneSetup(new ClienteController(repository)).build();

        mvc.perform(put("/api/clientes/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "nome": "Cliente Atualizado",
                                  "cpfCnpj": "529.982.247-25",
                                  "cep": "30130-000",
                                  "estado": "MG"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updatedBy").value("ana.admin"));

        verify(repository).save(cliente);
        assertThat(cliente.getUpdatedBy()).isEqualTo("ana.admin");
    }
}
