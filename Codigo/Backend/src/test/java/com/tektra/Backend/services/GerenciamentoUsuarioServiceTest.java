package com.tektra.Backend.services;

import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.domain.user.dto.AlterarSenhaRequest;
import com.tektra.Backend.domain.user.dto.CriarUsuarioRequest;
import com.tektra.Backend.domain.user.dto.UsuarioListaResponse;
import com.tektra.Backend.domain.user.dto.AtualizarUsuarioRequest;
import com.tektra.Backend.infra.exceptions.EmailDuplicadoException;
import com.tektra.Backend.infra.exceptions.AutoExclusaoException;
import com.tektra.Backend.infra.exceptions.UsuarioNaoEncontradoException;
import com.tektra.Backend.repositories.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GerenciamentoUsuarioServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private GerenciamentoUsuarioService service;

    private User adminUser;
    private User regularUser;

    @BeforeEach
    void setUp() {
        adminUser = new User("admin@tektra.com", "Admin User", "encoded-pass", UserRole.ADMIN, "(31)99999-0001");
        adminUser.setId(UUID.randomUUID());
        adminUser.setCreatedAt(LocalDateTime.of(2026, 1, 15, 10, 0));

        regularUser = new User("user@tektra.com", "Regular User", "encoded-pass", UserRole.USER, "(31)99999-0002");
        regularUser.setId(UUID.randomUUID());
        regularUser.setCreatedAt(LocalDateTime.of(2026, 2, 20, 14, 30));
    }

    @Nested
    @DisplayName("listarTodos()")
    class ListarTodos {

        @Test
        @DisplayName("deve retornar lista de todos os usuários ordenados por data de criação")
        void deveRetornarListaDeUsuarios() {
            when(userRepository.findAllByOrderByCreatedAtDesc())
                    .thenReturn(List.of(regularUser, adminUser));

            List<UsuarioListaResponse> result = service.listarTodos();

            assertThat(result).hasSize(2);
            assertThat(result.get(0).name()).isEqualTo("Regular User");
            assertThat(result.get(0).email()).isEqualTo("user@tektra.com");
            assertThat(result.get(1).name()).isEqualTo("Admin User");
            verify(userRepository).findAllByOrderByCreatedAtDesc();
        }

        @Test
        @DisplayName("deve retornar lista vazia quando não há usuários")
        void deveRetornarListaVazia() {
            when(userRepository.findAllByOrderByCreatedAtDesc())
                    .thenReturn(List.of());

            List<UsuarioListaResponse> result = service.listarTodos();

            assertThat(result).isEmpty();
        }
    }

    @Nested
    @DisplayName("listarTodosPaginado()")
    class ListarTodosPaginado {

        @Test
        @DisplayName("deve retornar página de usuários")
        void deveRetornarPaginaDeUsuarios() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<User> page = new PageImpl<>(List.of(adminUser, regularUser), pageable, 2);
            when(userRepository.findAllByOrderByCreatedAtDesc(pageable)).thenReturn(page);

            Page<UsuarioListaResponse> result = service.listarTodosPaginado(pageable);

            assertThat(result.getContent()).hasSize(2);
            assertThat(result.getTotalElements()).isEqualTo(2);
        }
    }

    @Nested
    @DisplayName("buscar()")
    class Buscar {

        @Test
        @DisplayName("deve buscar usuários com filtros")
        void deveBuscarComFiltros() {
            Pageable pageable = PageRequest.of(0, 10);
            Page<User> page = new PageImpl<>(List.of(adminUser), pageable, 1);
            when(userRepository.search("Admin", null, UserRole.ADMIN, pageable)).thenReturn(page);

            Page<UsuarioListaResponse> result = service.buscar("Admin", null, UserRole.ADMIN, pageable);

            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getContent().get(0).role()).isEqualTo(UserRole.ADMIN);
        }
    }

    @Nested
    @DisplayName("buscarPorId()")
    class BuscarPorId {

        @Test
        @DisplayName("deve retornar usuário quando encontrado")
        void deveRetornarUsuarioQuandoEncontrado() {
            when(userRepository.findById(adminUser.getId())).thenReturn(Optional.of(adminUser));

            UsuarioListaResponse result = service.buscarPorId(adminUser.getId());

            assertThat(result.id()).isEqualTo(adminUser.getId());
            assertThat(result.name()).isEqualTo("Admin User");
            assertThat(result.email()).isEqualTo("admin@tektra.com");
            assertThat(result.telefone()).isEqualTo("(31)99999-0001");
            assertThat(result.role()).isEqualTo(UserRole.ADMIN);
            assertThat(result.createdAt()).isEqualTo(adminUser.getCreatedAt());
        }

        @Test
        @DisplayName("deve lançar UsuarioNaoEncontradoException quando não encontrado")
        void deveLancarExcecaoQuandoNaoEncontrado() {
            UUID randomId = UUID.randomUUID();
            when(userRepository.findById(randomId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.buscarPorId(randomId))
                    .isInstanceOf(UsuarioNaoEncontradoException.class)
                    .hasMessage("Usuário não encontrado");
        }
    }

    @Nested
    @DisplayName("criar()")
    class Criar {

        @Test
        @DisplayName("deve criar usuário com sucesso")
        void deveCriarUsuarioComSucesso() {
            var request = new CriarUsuarioRequest(
                    "novo@tektra.com", "Novo User", "senha123", "(31)98888-0001", UserRole.USER, List.of("dashboard")
            );
            when(userRepository.existsByLogin("novo@tektra.com")).thenReturn(false);
            when(passwordEncoder.encode("senha123")).thenReturn("encoded-senha123");
            when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
                User saved = invocation.getArgument(0);
                saved.setId(UUID.randomUUID());
                saved.setCreatedAt(LocalDateTime.now());
                return saved;
            });

            UsuarioListaResponse result = service.criar(request);

            assertThat(result.name()).isEqualTo("Novo User");
            assertThat(result.email()).isEqualTo("novo@tektra.com");
            assertThat(result.telefone()).isEqualTo("(31)98888-0001");
            assertThat(result.role()).isEqualTo(UserRole.USER);
            assertThat(result.id()).isNotNull();

            ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
            verify(userRepository).save(captor.capture());
            User savedUser = captor.getValue();
            assertThat(savedUser.getPassword()).isEqualTo("encoded-senha123");
            assertThat(savedUser.getLogin()).isEqualTo("novo@tektra.com");
            assertThat(savedUser.getScreenPermissions()).containsExactly("dashboard");
        }

        @Test
        @DisplayName("deve lançar EmailDuplicadoException quando email já existe")
        void deveLancarExcecaoQuandoEmailDuplicado() {
            var request = new CriarUsuarioRequest(
                    "admin@tektra.com", "Duplicado", "senha123", null, UserRole.USER, List.of("dashboard")
            );
            when(userRepository.existsByLogin("admin@tektra.com")).thenReturn(true);

            assertThatThrownBy(() -> service.criar(request))
                    .isInstanceOf(EmailDuplicadoException.class)
                    .hasMessage("Já existe um usuário com este email");

            verify(userRepository, never()).save(any());
        }

        @Test
        @DisplayName("deve criptografar a senha antes de salvar")
        void deveCriptografarSenha() {
            var request = new CriarUsuarioRequest(
                    "test@tektra.com", "Test", "minhasenha", null, UserRole.USER, List.of("chat")
            );
            when(userRepository.existsByLogin(anyString())).thenReturn(false);
            when(passwordEncoder.encode("minhasenha")).thenReturn("$2a$10$hashed");
            when(userRepository.save(any(User.class))).thenAnswer(inv -> {
                User u = inv.getArgument(0);
                u.setId(UUID.randomUUID());
                return u;
            });

            service.criar(request);

            verify(passwordEncoder).encode("minhasenha");
            ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
            verify(userRepository).save(captor.capture());
            assertThat(captor.getValue().getPassword()).isEqualTo("$2a$10$hashed");
        }
    }

    @Nested
    @DisplayName("atualizar()")
    class Atualizar {

        @Test
        @DisplayName("deve atualizar nome, telefone e role do usuário")
        void deveAtualizarUsuario() {
            var request = new AtualizarUsuarioRequest("Nome Atualizado", "(31)97777-0001", UserRole.ADMIN, null);
            when(userRepository.findById(regularUser.getId())).thenReturn(Optional.of(regularUser));
            when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

            UsuarioListaResponse result = service.atualizar(regularUser.getId(), request);

            assertThat(result.name()).isEqualTo("Nome Atualizado");
            assertThat(result.telefone()).isEqualTo("(31)97777-0001");
            assertThat(result.role()).isEqualTo(UserRole.ADMIN);
            assertThat(result.email()).isEqualTo("user@tektra.com");
        }

        @Test
        @DisplayName("não deve alterar login nem senha ao atualizar")
        void naoDeveAlterarLoginNemSenha() {
            var request = new AtualizarUsuarioRequest("Outro Nome", null, UserRole.USER, List.of("dashboard"));
            when(userRepository.findById(regularUser.getId())).thenReturn(Optional.of(regularUser));
            when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

            service.atualizar(regularUser.getId(), request);

            ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
            verify(userRepository).save(captor.capture());
            User updated = captor.getValue();
            assertThat(updated.getLogin()).isEqualTo("user@tektra.com");
            assertThat(updated.getPassword()).isEqualTo("encoded-pass");
            assertThat(updated.getScreenPermissions()).containsExactly("dashboard");
        }

        @Test
        @DisplayName("deve lançar UsuarioNaoEncontradoException quando usuário não existe")
        void deveLancarExcecaoQuandoNaoExiste() {
            UUID randomId = UUID.randomUUID();
            var request = new AtualizarUsuarioRequest("Nome", null, UserRole.USER, List.of("dashboard"));
            when(userRepository.findById(randomId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.atualizar(randomId, request))
                    .isInstanceOf(UsuarioNaoEncontradoException.class);

            verify(userRepository, never()).save(any());
        }
    }

    @Nested
    @DisplayName("excluir()")
    class Excluir {

        @Test
        @DisplayName("deve excluir usuário com sucesso")
        void deveExcluirUsuarioComSucesso() {
            when(userRepository.findById(regularUser.getId())).thenReturn(Optional.of(regularUser));

            service.excluir(regularUser.getId(), "admin@tektra.com");

            verify(userRepository).delete(regularUser);
        }

        @Test
        @DisplayName("deve lançar AutoExclusaoException ao tentar excluir o próprio usuário")
        void deveLancarExcecaoAoExcluirProprioUsuario() {
            when(userRepository.findById(adminUser.getId())).thenReturn(Optional.of(adminUser));

            assertThatThrownBy(() -> service.excluir(adminUser.getId(), "admin@tektra.com"))
                    .isInstanceOf(AutoExclusaoException.class)
                    .hasMessage("Não é permitido excluir o próprio usuário");

            verify(userRepository, never()).delete(any());
        }

        @Test
        @DisplayName("deve lançar UsuarioNaoEncontradoException quando usuário não existe")
        void deveLancarExcecaoQuandoNaoExiste() {
            UUID randomId = UUID.randomUUID();
            when(userRepository.findById(randomId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.excluir(randomId, "admin@tektra.com"))
                    .isInstanceOf(UsuarioNaoEncontradoException.class);

            verify(userRepository, never()).delete(any());
        }
    }

    @Nested
    @DisplayName("alterarSenha()")
    class AlterarSenha {

        @Test
        @DisplayName("deve alterar senha com sucesso quando senha atual está correta")
        void deveAlterarSenhaComSucesso() {
            var request = new AlterarSenhaRequest("senhaAtual", "novaSenha123");
            when(userRepository.findById(regularUser.getId())).thenReturn(Optional.of(regularUser));
            when(passwordEncoder.matches("senhaAtual", "encoded-pass")).thenReturn(true);
            when(passwordEncoder.encode("novaSenha123")).thenReturn("encoded-nova");
            when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

            service.alterarSenha(regularUser.getId(), request, "admin@tektra.com");

            ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
            verify(userRepository).save(captor.capture());
            assertThat(captor.getValue().getPassword()).isEqualTo("encoded-nova");
        }

        @Test
        @DisplayName("deve lançar IllegalArgumentException quando senha atual está incorreta")
        void deveLancarExcecaoQuandoSenhaIncorreta() {
            var request = new AlterarSenhaRequest("senhaErrada", "novaSenha123");
            when(userRepository.findById(regularUser.getId())).thenReturn(Optional.of(regularUser));
            when(passwordEncoder.matches("senhaErrada", "encoded-pass")).thenReturn(false);

            assertThatThrownBy(() -> service.alterarSenha(regularUser.getId(), request, "admin@tektra.com"))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessage("Senha atual incorreta");

            verify(userRepository, never()).save(any());
        }

        @Test
        @DisplayName("deve lançar UsuarioNaoEncontradoException quando usuário não existe")
        void deveLancarExcecaoQuandoNaoExiste() {
            UUID randomId = UUID.randomUUID();
            var request = new AlterarSenhaRequest("senha", "novaSenha");
            when(userRepository.findById(randomId)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> service.alterarSenha(randomId, request, "admin@tektra.com"))
                    .isInstanceOf(UsuarioNaoEncontradoException.class);
        }
    }
}
