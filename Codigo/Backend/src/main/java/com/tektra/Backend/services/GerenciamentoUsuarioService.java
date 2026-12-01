package com.tektra.Backend.services;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tektra.Backend.domain.user.ScreenPermission;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.domain.user.dto.AlterarSenhaRequest;
import com.tektra.Backend.domain.user.dto.AtualizarUsuarioRequest;
import com.tektra.Backend.domain.user.dto.CriarUsuarioRequest;
import com.tektra.Backend.domain.user.dto.ResetSenhaRequest;
import com.tektra.Backend.domain.user.dto.UsuarioListaResponse;
import com.tektra.Backend.infra.exceptions.AutoExclusaoException;
import com.tektra.Backend.infra.exceptions.EmailDuplicadoException;
import com.tektra.Backend.infra.exceptions.UsuarioNaoEncontradoException;
import com.tektra.Backend.repositories.UserRepository;

@Service
public class GerenciamentoUsuarioService {

    private static final Logger log = LoggerFactory.getLogger(GerenciamentoUsuarioService.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public GerenciamentoUsuarioService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UsuarioListaResponse> listarTodos() {
        return userRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(UsuarioListaResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<UsuarioListaResponse> listarTodosPaginado(Pageable pageable) {
        return userRepository.findAllByOrderByCreatedAtDesc(pageable)
                .map(UsuarioListaResponse::from);
    }

    @Transactional(readOnly = true)
    public Page<UsuarioListaResponse> buscar(String name, String email, UserRole role, Pageable pageable) {
        return userRepository.search(name, email, role, pageable)
                .map(UsuarioListaResponse::from);
    }

    @Transactional(readOnly = true)
    public UsuarioListaResponse buscarPorId(UUID id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsuarioNaoEncontradoException("Usuário não encontrado"));
        return UsuarioListaResponse.from(user);
    }

    @Transactional
    public UsuarioListaResponse criar(CriarUsuarioRequest request) {
        if (userRepository.existsByLogin(request.login())) {
            throw new EmailDuplicadoException("Já existe um usuário com este email");
        }

        String encryptedPassword = passwordEncoder.encode(request.password());
        User newUser = new User(request.login(), request.name(), encryptedPassword, request.role(), request.telefone());
        aplicarPermissoesTela(newUser, request.role(), request.permissoesTela());
        User saved = userRepository.save(newUser);
        log.info("Usuário criado: id={}, email={}", saved.getId(), saved.getLogin());
        return UsuarioListaResponse.from(saved);
    }

    @Transactional
    public UsuarioListaResponse atualizar(UUID id, AtualizarUsuarioRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsuarioNaoEncontradoException("Usuário não encontrado"));

        user.setName(request.name());
        user.setTelefone(request.telefone());
        user.setRole(request.role());
        aplicarPermissoesTela(user, request.role(), request.permissoesTela());

        User updated = userRepository.save(user);
        log.info("Usuário atualizado: id={}, email={}", updated.getId(), updated.getLogin());
        return UsuarioListaResponse.from(updated);
    }

    @Transactional
    public void excluir(UUID id, String loggedInUserLogin) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsuarioNaoEncontradoException("Usuário não encontrado"));

        if (user.getLogin().equals(loggedInUserLogin)) {
            throw new AutoExclusaoException("Não é permitido excluir o próprio usuário");
        }

        userRepository.delete(user);
        log.info("Usuário excluído: id={}, email={}, por={}", id, user.getLogin(), loggedInUserLogin);
    }

    @Transactional
    public void alterarPropriaSenha(String loggedInUserLogin, AlterarSenhaRequest request) {
        if (!(userRepository.findByLogin(loggedInUserLogin) instanceof User user)) {
            throw new UsuarioNaoEncontradoException("Usuário não encontrado");
        }
        alterarSenha(user.getId(), request, loggedInUserLogin);
    }

    @Transactional
    public void alterarSenha(UUID id, AlterarSenhaRequest request, String loggedInUserLogin) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsuarioNaoEncontradoException("Usuário não encontrado"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new IllegalArgumentException("Senha atual incorreta");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        log.info("Senha alterada para usuário: id={}, por={}", id, loggedInUserLogin);
    }

    @Transactional
    public void resetSenha(UUID id, ResetSenhaRequest request, String loggedInUserLogin) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new UsuarioNaoEncontradoException("Usuário não encontrado"));

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        log.info("Senha resetada para usuário: id={}, por={}", id, loggedInUserLogin);
    }

    private void aplicarPermissoesTela(User user, UserRole role, List<String> permissoesTela) {
        if (role == UserRole.ADMIN) {
            user.getScreenPermissions().clear();
            return;
        }

        if (permissoesTela == null) {
            if (user.getScreenPermissions().isEmpty()) {
                throw new IllegalArgumentException(
                        "Selecione ao menos uma tela de acesso para o funcionário."
                );
            }
            return;
        }

        for (String key : permissoesTela) {
            if (key != null && !key.isBlank() && !ScreenPermission.isValidKey(key.trim())) {
                throw new IllegalArgumentException("Permissão de tela inválida: " + key);
            }
        }

        Set<String> normalizadas = ScreenPermission.normalizeKeys(permissoesTela);
        if (normalizadas.isEmpty()) {
            throw new IllegalArgumentException(
                    "Selecione ao menos uma tela de acesso para o funcionário."
            );
        }

        user.getScreenPermissions().clear();
        user.getScreenPermissions().addAll(normalizadas);
    }
}
