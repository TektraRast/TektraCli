package com.tektra.Backend.controllers;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.domain.user.dto.AlterarSenhaRequest;
import com.tektra.Backend.domain.user.dto.CriarUsuarioRequest;
import com.tektra.Backend.domain.user.dto.UsuarioListaResponse;
import com.tektra.Backend.domain.user.dto.AtualizarUsuarioRequest;
import com.tektra.Backend.infra.exceptions.EmailDuplicadoException;
import com.tektra.Backend.infra.exceptions.TratadorGlobalExcecoes;
import com.tektra.Backend.infra.exceptions.AutoExclusaoException;
import com.tektra.Backend.infra.exceptions.UsuarioNaoEncontradoException;
import com.tektra.Backend.services.GerenciamentoUsuarioService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class GerenciamentoUsuarioControllerTest {

    private MockMvc mockMvc;
    private GerenciamentoUsuarioService service;
    private ObjectMapper objectMapper;
    private User adminUser;

    @BeforeEach
    void setUp() {
        service = mock(GerenciamentoUsuarioService.class);
        objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());

        adminUser = new User("admin@tektra.com", "Admin", "encoded", UserRole.ADMIN, "(31)99999-0001");
        adminUser.setId(UUID.randomUUID());
        adminUser.setCreatedAt(LocalDateTime.now());

        var auth = new UsernamePasswordAuthenticationToken(adminUser, null, adminUser.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);

        mockMvc = MockMvcBuilders.standaloneSetup(new GerenciamentoUsuarioController(service))
                .setControllerAdvice(new TratadorGlobalExcecoes())
                .setCustomArgumentResolvers(
                        new AuthenticationPrincipalArgumentResolver(),
                        new PageableHandlerMethodArgumentResolver()
                )
                .build();
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private UsuarioListaResponse respostaExemplo(UUID id, String name, String email, UserRole role) {
        List<String> permissoes = role == UserRole.ADMIN ? List.of() : List.of("dashboard");
        return new UsuarioListaResponse(
                id, name, email, "(31)99999-0001", LocalDateTime.of(2026, 4, 10, 10, 0), role, permissoes
        );
    }

    @Nested
    @DisplayName("GET /api/users")
    class ListarTodos {

        @Test
        @DisplayName("deve retornar 200 com lista de usuários")
        void deveRetornar200ComLista() throws Exception {
            var users = List.of(
                    respostaExemplo(UUID.randomUUID(), "Maria", "maria@tektra.com", UserRole.ADMIN),
                    respostaExemplo(UUID.randomUUID(), "João", "joao@tektra.com", UserRole.USER)
            );
            when(service.listarTodos()).thenReturn(users);

            mockMvc.perform(get("/api/users"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(2)))
                    .andExpect(jsonPath("$[0].name", is("Maria")))
                    .andExpect(jsonPath("$[0].email", is("maria@tektra.com")))
                    .andExpect(jsonPath("$[0].role", is("ADMIN")))
                    .andExpect(jsonPath("$[1].name", is("João")))
                    .andExpect(jsonPath("$[1].role", is("USER")));
        }

        @Test
        @DisplayName("deve retornar 200 com lista vazia")
        void deveRetornar200ComListaVazia() throws Exception {
            when(service.listarTodos()).thenReturn(List.of());

            mockMvc.perform(get("/api/users"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$", hasSize(0)));
        }
    }

    @Nested
    @DisplayName("GET /api/users/paginated")
    class ListarPaginado {

        @Test
        @DisplayName("deve retornar 200 com página de usuários")
        void deveRetornar200ComPagina() throws Exception {
            var response = respostaExemplo(UUID.randomUUID(), "Maria", "maria@tektra.com", UserRole.ADMIN);
            Page<UsuarioListaResponse> page = new PageImpl<>(List.of(response), PageRequest.of(0, 20), 1);
            when(service.listarTodosPaginado(any())).thenReturn(page);

            mockMvc.perform(get("/api/users/paginated").param("page", "0").param("size", "20"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content", hasSize(1)))
                    .andExpect(jsonPath("$.content[0].name", is("Maria")))
                    .andExpect(jsonPath("$.totalElements", is(1)));
        }
    }

    @Nested
    @DisplayName("GET /api/users/search")
    class Buscar {

        @Test
        @DisplayName("deve retornar 200 com resultados filtrados")
        void deveRetornar200ComResultados() throws Exception {
            var response = respostaExemplo(UUID.randomUUID(), "Admin User", "admin@tektra.com", UserRole.ADMIN);
            Page<UsuarioListaResponse> page = new PageImpl<>(List.of(response), PageRequest.of(0, 20), 1);
            when(service.buscar(eq("Admin"), any(), any(), any())).thenReturn(page);

            mockMvc.perform(get("/api/users/search").param("name", "Admin"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content", hasSize(1)))
                    .andExpect(jsonPath("$.content[0].name", is("Admin User")));
        }
    }

    @Nested
    @DisplayName("GET /api/users/{id}")
    class BuscarPorId {

        @Test
        @DisplayName("deve retornar 200 quando usuário encontrado")
        void deveRetornar200QuandoEncontrado() throws Exception {
            UUID userId = UUID.randomUUID();
            var response = respostaExemplo(userId, "Maria", "maria@tektra.com", UserRole.USER);
            when(service.buscarPorId(userId)).thenReturn(response);

            mockMvc.perform(get("/api/users/{id}", userId))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id", is(userId.toString())))
                    .andExpect(jsonPath("$.name", is("Maria")))
                    .andExpect(jsonPath("$.email", is("maria@tektra.com")))
                    .andExpect(jsonPath("$.role", is("USER")));
        }

        @Test
        @DisplayName("deve retornar 404 quando usuário não encontrado")
        void deveRetornar404QuandoNaoEncontrado() throws Exception {
            UUID userId = UUID.randomUUID();
            when(service.buscarPorId(userId)).thenThrow(new UsuarioNaoEncontradoException("Usuário não encontrado"));

            mockMvc.perform(get("/api/users/{id}", userId))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.error", is("Usuário não encontrado")));
        }
    }

    @Nested
    @DisplayName("POST /api/users")
    class Criar {

        @Test
        @DisplayName("deve retornar 201 ao criar usuário com sucesso")
        void deveRetornar201AoCriar() throws Exception {
            UUID newId = UUID.randomUUID();
            var request = new CriarUsuarioRequest(
                    "novo@tektra.com", "Novo User", "senha123", "(31)98888-0001", UserRole.USER, List.of("dashboard")
            );
            var response = new UsuarioListaResponse(
                    newId, "Novo User", "novo@tektra.com", "(31)98888-0001",
                    LocalDateTime.of(2026, 4, 14, 12, 0), UserRole.USER, List.of("dashboard")
            );
            when(service.criar(any(CriarUsuarioRequest.class))).thenReturn(response);

            mockMvc.perform(post("/api/users")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.id", is(newId.toString())))
                    .andExpect(jsonPath("$.name", is("Novo User")))
                    .andExpect(jsonPath("$.email", is("novo@tektra.com")))
                    .andExpect(jsonPath("$.role", is("USER")));
        }

        @Test
        @DisplayName("deve retornar 409 quando email já existe")
        void deveRetornar409QuandoEmailDuplicado() throws Exception {
            var request = new CriarUsuarioRequest(
                    "admin@tektra.com", "Duplicado", "senha123", null, UserRole.USER, List.of("dashboard")
            );
            when(service.criar(any(CriarUsuarioRequest.class)))
                    .thenThrow(new EmailDuplicadoException("Já existe um usuário com este email"));

            mockMvc.perform(post("/api/users")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.error", is("Já existe um usuário com este email")));
        }

        @Test
        @DisplayName("deve retornar 400 quando dados de criação são inválidos")
        void deveRetornar400QuandoDadosInvalidos() throws Exception {
            var invalidJson = """
                    {
                        "login": "",
                        "name": "",
                        "password": "ab",
                        "role": null
                    }
                    """;

            mockMvc.perform(post("/api/users")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(invalidJson))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("PUT /api/users/{id}")
    class Atualizar {

        @Test
        @DisplayName("deve retornar 200 ao atualizar com sucesso")
        void deveRetornar200AoAtualizar() throws Exception {
            UUID userId = UUID.randomUUID();
            var request = new AtualizarUsuarioRequest("Nome Atualizado", "(31)97777-0001", UserRole.ADMIN, null);
            var response = new UsuarioListaResponse(
                    userId, "Nome Atualizado", "user@tektra.com", "(31)97777-0001",
                    LocalDateTime.of(2026, 4, 10, 10, 0), UserRole.ADMIN, List.of()
            );
            when(service.atualizar(eq(userId), any(AtualizarUsuarioRequest.class))).thenReturn(response);

            mockMvc.perform(put("/api/users/{id}", userId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.name", is("Nome Atualizado")))
                    .andExpect(jsonPath("$.telefone", is("(31)97777-0001")))
                    .andExpect(jsonPath("$.role", is("ADMIN")));
        }

        @Test
        @DisplayName("deve retornar 404 quando usuário não encontrado")
        void deveRetornar404QuandoNaoEncontrado() throws Exception {
            UUID userId = UUID.randomUUID();
            var request = new AtualizarUsuarioRequest("Nome", "(31)97777-0001", UserRole.USER, List.of("dashboard"));
            when(service.atualizar(eq(userId), any(AtualizarUsuarioRequest.class)))
                    .thenThrow(new UsuarioNaoEncontradoException("Usuário não encontrado"));

            mockMvc.perform(put("/api/users/{id}", userId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.error", is("Usuário não encontrado")));
        }

        @Test
        @DisplayName("deve retornar 400 quando nome é vazio")
        void deveRetornar400QuandoNomeVazio() throws Exception {
            UUID userId = UUID.randomUUID();
            var invalidJson = """
                    {
                        "name": "",
                        "role": "USER"
                    }
                    """;

            mockMvc.perform(put("/api/users/{id}", userId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(invalidJson))
                    .andExpect(status().isBadRequest());
        }
    }

    @Nested
    @DisplayName("DELETE /api/users/{id}")
    class Excluir {

        @Test
        @DisplayName("deve retornar 204 ao excluir com sucesso")
        void deveRetornar204AoExcluir() throws Exception {
            UUID userId = UUID.randomUUID();
            doNothing().when(service).excluir(eq(userId), eq("admin@tektra.com"));

            mockMvc.perform(delete("/api/users/{id}", userId))
                    .andExpect(status().isNoContent());

            verify(service).excluir(userId, "admin@tektra.com");
        }

        @Test
        @DisplayName("deve retornar 403 ao tentar excluir o próprio usuário")
        void deveRetornar403AoAutoExcluir() throws Exception {
            doThrow(new AutoExclusaoException("Não é permitido excluir o próprio usuário"))
                    .when(service).excluir(eq(adminUser.getId()), eq("admin@tektra.com"));

            mockMvc.perform(delete("/api/users/{id}", adminUser.getId()))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.error", is("Não é permitido excluir o próprio usuário")));
        }

        @Test
        @DisplayName("deve retornar 404 quando usuário não existe")
        void deveRetornar404QuandoNaoExiste() throws Exception {
            UUID userId = UUID.randomUUID();
            doThrow(new UsuarioNaoEncontradoException("Usuário não encontrado"))
                    .when(service).excluir(eq(userId), anyString());

            mockMvc.perform(delete("/api/users/{id}", userId))
                    .andExpect(status().isNotFound());
        }
    }

    @Nested
    @DisplayName("PATCH /api/users/{id}/password")
    class AlterarSenha {

        @Test
        @DisplayName("deve retornar 204 ao alterar senha com sucesso")
        void deveRetornar204AoAlterarSenha() throws Exception {
            UUID userId = UUID.randomUUID();
            var request = new AlterarSenhaRequest("senhaAtual", "novaSenha123");
            doNothing().when(service).alterarSenha(eq(userId), any(AlterarSenhaRequest.class), eq("admin@tektra.com"));

            mockMvc.perform(patch("/api/users/{id}/password", userId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isNoContent());
        }

        @Test
        @DisplayName("deve retornar 400 quando senha atual está incorreta")
        void deveRetornar400QuandoSenhaIncorreta() throws Exception {
            UUID userId = UUID.randomUUID();
            var request = new AlterarSenhaRequest("senhaErrada", "novaSenha123");
            doThrow(new IllegalArgumentException("Senha atual incorreta"))
                    .when(service).alterarSenha(eq(userId), any(AlterarSenhaRequest.class), anyString());

            mockMvc.perform(patch("/api/users/{id}/password", userId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error", is("Senha atual incorreta")));
        }

        @Test
        @DisplayName("deve retornar 400 quando nova senha é muito curta")
        void deveRetornar400QuandoSenhaCurta() throws Exception {
            UUID userId = UUID.randomUUID();
            var invalidJson = """
                    {
                        "currentPassword": "senhaAtual",
                        "newPassword": "ab"
                    }
                    """;

            mockMvc.perform(patch("/api/users/{id}/password", userId)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(invalidJson))
                    .andExpect(status().isBadRequest());
        }
    }
}
