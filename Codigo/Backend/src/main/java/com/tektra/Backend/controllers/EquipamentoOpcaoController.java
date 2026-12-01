package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.equipamento.dto.EquipamentoOpcaoResponse;
import com.tektra.Backend.services.EquipamentoOpcaoService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/equipamentos/opcoes")
public class EquipamentoOpcaoController {

    private final EquipamentoOpcaoService equipamentoOpcaoService;

    public EquipamentoOpcaoController(EquipamentoOpcaoService equipamentoOpcaoService) {
        this.equipamentoOpcaoService = equipamentoOpcaoService;
    }

    @GetMapping({ "", "/rastreadores" })
    public ResponseEntity<List<EquipamentoOpcaoResponse>> listarRastreadoresAgrupados() {
        return ResponseEntity.ok(equipamentoOpcaoService.listarRastreadoresAgrupados());
    }
}
