package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.domain.user.dto.AlterarSenhaRequest;
import com.tektra.Backend.domain.user.dto.CriarUsuarioRequest;
import com.tektra.Backend.domain.user.dto.ResetSenhaRequest;
import com.tektra.Backend.domain.user.dto.UsuarioListaResponse;
import com.tektra.Backend.domain.user.dto.AtualizarUsuarioRequest;
import com.tektra.Backend.services.GerenciamentoUsuarioService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
public class GerenciamentoUsuarioController {

    private final GerenciamentoUsuarioService gerenciamentoUsuarioService;

    public GerenciamentoUsuarioController(GerenciamentoUsuarioService gerenciamentoUsuarioService) {
        this.gerenciamentoUsuarioService = gerenciamentoUsuarioService;
    }

    @GetMapping("/me")
    public ResponseEntity<UsuarioListaResponse> perfilAtual(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(UsuarioListaResponse.from(user));
    }

    @GetMapping
    public ResponseEntity<List<UsuarioListaResponse>> listarTodos() {
        return ResponseEntity.ok(gerenciamentoUsuarioService.listarTodos());
    }

    @GetMapping("/paginated")
    public ResponseEntity<Page<UsuarioListaResponse>> listarTodosPaginado(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(gerenciamentoUsuarioService.listarTodosPaginado(pageable));
    }

    @GetMapping("/search")
    public ResponseEntity<Page<UsuarioListaResponse>> buscar(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) UserRole role,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return ResponseEntity.ok(gerenciamentoUsuarioService.buscar(name, email, role, pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UsuarioListaResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(gerenciamentoUsuarioService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<UsuarioListaResponse> criar(@RequestBody @Valid CriarUsuarioRequest request) {
        UsuarioListaResponse created = gerenciamentoUsuarioService.criar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<UsuarioListaResponse> atualizar(
            @PathVariable UUID id,
            @RequestBody @Valid AtualizarUsuarioRequest request
    ) {
        return ResponseEntity.ok(gerenciamentoUsuarioService.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable UUID id, @AuthenticationPrincipal User loggedUser) {
        gerenciamentoUsuarioService.excluir(id, loggedUser.getLogin());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/me/password")
    public ResponseEntity<Void> alterarPropriaSenha(
            @RequestBody @Valid AlterarSenhaRequest request,
            @AuthenticationPrincipal User loggedUser
    ) {
        gerenciamentoUsuarioService.alterarPropriaSenha(loggedUser.getLogin(), request);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/password")
    public ResponseEntity<Void> alterarSenha(
            @PathVariable UUID id,
            @RequestBody @Valid AlterarSenhaRequest request,
            @AuthenticationPrincipal User loggedUser
    ) {
        gerenciamentoUsuarioService.alterarSenha(id, request, loggedUser.getLogin());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/password/reset")
    public ResponseEntity<Void> resetSenha(
            @PathVariable UUID id,
            @RequestBody @Valid ResetSenhaRequest request,
            @AuthenticationPrincipal User loggedUser
    ) {
        gerenciamentoUsuarioService.resetSenha(id, request, loggedUser.getLogin());
        return ResponseEntity.noContent().build();
    }
}
