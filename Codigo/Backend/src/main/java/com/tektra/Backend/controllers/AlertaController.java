package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.alerta.dto.AlertaResponseDTO;
import com.tektra.Backend.services.AlertaService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/alertas")
public class AlertaController {

    private final AlertaService alertaService;

    public AlertaController(AlertaService alertaService) {
        this.alertaService = alertaService;
    }

    @GetMapping
    public List<AlertaResponseDTO> listarAlertas(
            @RequestParam(defaultValue = "false") boolean sincronizarPacotes
    ) {
        return alertaService.listarAlertas(sincronizarPacotes);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletarAlerta(@PathVariable Long id) {
        alertaService.deletarAlerta(id);
    }
}
