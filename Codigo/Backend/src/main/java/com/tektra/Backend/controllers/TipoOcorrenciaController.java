package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.ocorrencia.Tipo;
import com.tektra.Backend.domain.ocorrencia.dto.TipoOcorrenciaRequest;
import com.tektra.Backend.domain.ocorrencia.dto.TipoOcorrenciaResponse;
import com.tektra.Backend.services.TipoOcorrenciaService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/tipos-ocorrencia")
public class TipoOcorrenciaController {

    private final TipoOcorrenciaService service;

    public TipoOcorrenciaController(TipoOcorrenciaService service) {
        this.service = service;
    }

    @GetMapping
    public List<TipoOcorrenciaResponse> listar() {
        return service.listar().stream()
                .map(TipoOcorrenciaResponse::from)
                .toList();
    }

    @PostMapping
    public ResponseEntity<?> criar(@RequestBody @Valid TipoOcorrenciaRequest body) {
        try {
            Tipo salvo = service.criar(body.nome());
            return ResponseEntity.status(HttpStatus.CREATED).body(TipoOcorrenciaResponse.from(salvo));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", ex.getMessage()));
        }
    }
}
