package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.user.AuthenticationDTO;
import com.tektra.Backend.domain.user.LoginResponseDTO;
import com.tektra.Backend.domain.user.RegisterDTO;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.dto.CriarUsuarioRequest;
import com.tektra.Backend.domain.user.dto.UsuarioListaResponse;
import com.tektra.Backend.infra.security.TokenService;
import com.tektra.Backend.services.GerenciamentoUsuarioService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("auth")
public class AuthenticationController {

    private final AuthenticationManager authenticationManager;
    private final TokenService tokenService;
    private final GerenciamentoUsuarioService gerenciamentoUsuarioService;

    public AuthenticationController(
            AuthenticationManager authenticationManager,
            TokenService tokenService,
            GerenciamentoUsuarioService gerenciamentoUsuarioService
    ) {
        this.authenticationManager = authenticationManager;
        this.tokenService = tokenService;
        this.gerenciamentoUsuarioService = gerenciamentoUsuarioService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@RequestBody @Valid AuthenticationDTO data) {
        var usernamePassword = new UsernamePasswordAuthenticationToken(data.login(), data.password());
        var auth = this.authenticationManager.authenticate(usernamePassword);
        var token = this.tokenService.generateToken((User) auth.getPrincipal());

        return ResponseEntity.ok(new LoginResponseDTO(token));
    }

    @PostMapping("/register")
    public ResponseEntity<UsuarioListaResponse> register(@RequestBody @Valid RegisterDTO data) {
        CriarUsuarioRequest request = new CriarUsuarioRequest(
                data.login(),
                data.name(),
                data.password(),
                data.telefone(),
                data.role(),
                data.permissoesTela()
        );
        UsuarioListaResponse created = gerenciamentoUsuarioService.criar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
