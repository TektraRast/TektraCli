package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.instalador.dto.AtualizarInstaladorRequest;
import com.tektra.Backend.domain.instalador.dto.CriarInstaladorRequest;
import com.tektra.Backend.domain.instalador.dto.InstaladorResponse;
import com.tektra.Backend.services.InstaladorService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/instaladores")
public class InstaladorController {

    private final InstaladorService instaladorService;

    public InstaladorController(InstaladorService instaladorService) {
        this.instaladorService = instaladorService;
    }

    @GetMapping
    public ResponseEntity<List<InstaladorResponse>> listarTodos() {
        return ResponseEntity.ok(instaladorService.listarTodos());
    }

    @GetMapping("/ativos")
    public ResponseEntity<List<InstaladorResponse>> listarAtivos() {
        return ResponseEntity.ok(instaladorService.listarAtivos());
    }

    @GetMapping("/{id}")
    public ResponseEntity<InstaladorResponse> buscarPorId(@PathVariable UUID id) {
        return ResponseEntity.ok(instaladorService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<InstaladorResponse> criar(@RequestBody @Valid CriarInstaladorRequest request) {
        InstaladorResponse created = instaladorService.criar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<InstaladorResponse> atualizar(
            @PathVariable UUID id,
            @RequestBody @Valid AtualizarInstaladorRequest request
    ) {
        return ResponseEntity.ok(instaladorService.atualizar(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desativar(@PathVariable UUID id) {
        instaladorService.desativar(id);
        return ResponseEntity.noContent().build();
    }
}
