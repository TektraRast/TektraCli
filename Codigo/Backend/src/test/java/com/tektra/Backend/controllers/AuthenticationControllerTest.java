package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.infra.security.TokenService;
import com.tektra.Backend.services.GerenciamentoUsuarioService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthenticationControllerTest {

    @Test
    void loginDevolveTokenSemExporSenha() throws Exception {
        AuthenticationManager authenticationManager = mock(AuthenticationManager.class);
        TokenService tokenService = mock(TokenService.class);
        GerenciamentoUsuarioService usuarios = mock(GerenciamentoUsuarioService.class);
        User user = new User("demo.admin@tektra.local", "Helena Duarte", "hash", UserRole.ADMIN, null);
        when(authenticationManager.authenticate(any())).thenReturn(
                new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities())
        );
        when(tokenService.generateToken(any())).thenReturn("token-de-teste");

        MockMvc mockMvc = MockMvcBuilders
                .standaloneSetup(new AuthenticationController(authenticationManager, tokenService, usuarios))
                .build();

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"login\":\"demo.admin@tektra.local\",\"password\":\"senha\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("token-de-teste"))
                .andExpect(jsonPath("$.password").doesNotExist());
    }
}
