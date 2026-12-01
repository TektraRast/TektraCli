package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.ocorrencia.Ocorrencia;
import com.tektra.Backend.domain.ocorrencia.dto.OcorrenciaRequest;
import com.tektra.Backend.domain.ocorrencia.dto.OcorrenciaResponse;
import com.tektra.Backend.domain.ocorrencia.dto.ResponsavelOcorrenciaOption;
import com.tektra.Backend.domain.ocorrencia.dto.ResolverOcorrenciaRequest;
import com.tektra.Backend.domain.ocorrencia.dto.ResolverOcorrenciaResponse;
import com.tektra.Backend.services.OcorrenciaService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/ocorrencias")
public class OcorrenciaController {

    private final OcorrenciaService service;

    public OcorrenciaController(OcorrenciaService service) {
        this.service = service;
    }

    @PostMapping
    public OcorrenciaResponse criar(@RequestBody OcorrenciaRequest dto) {
        Ocorrencia ocorrencia = service.criar(
                dto.veiculoPlaca(),
                dto.responsavel(),
                dto.instalador(),
                dto.status(),
                dto.tipo(),
                dto.descricao(),
                dto.rastreadorId(),
                null
        );

        return toDTO(ocorrencia);
    }

    @GetMapping("/responsaveis")
    public List<ResponsavelOcorrenciaOption> listarResponsaveis() {
        return service.listarResponsaveisOpcoes();
    }

    @GetMapping
    public List<OcorrenciaResponse> listar(
            @RequestParam(required = false) Long statusId,
            @RequestParam(required = false) Long tipoId
    ) {
        return service.filtrar(statusId, tipoId)
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @PutMapping("{id}")
    public OcorrenciaResponse atualizar(
            @PathVariable Long id,
            @RequestBody OcorrenciaRequest dto
    ) {
        Ocorrencia ocorrencia = service.atualizar(
                id,
                dto.veiculoPlaca(),
                dto.responsavel(),
                dto.instalador(),
                dto.status(),
                dto.tipo(),
                dto.descricao()
        );

        return toDTO(ocorrencia);
    }

    @PostMapping("/{id}/resolver")
    public ResponseEntity<?> resolver(
            @PathVariable Long id,
            @RequestBody(required = false) ResolverOcorrenciaRequest dto
    ) {
        try {
            Boolean equipamentoRecuperado = dto != null ? dto.equipamentoRecuperado() : null;
            ResolverOcorrenciaResponse response = service.resolver(id, equipamentoRecuperado);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", ex.getMessage()));
        }
    }

    @PostMapping("/{id}/marcar-equipamento-recuperado")
    public ResponseEntity<?> marcarEquipamentoRecuperado(@PathVariable Long id) {
        try {
            ResolverOcorrenciaResponse response = service.marcarEquipamentoRecuperado(id);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("mensagem", ex.getMessage()));
        }
    }

    @DeleteMapping("{id}")
    public void deletar(@PathVariable Long id) {
        service.deletar(id);
    }

    private OcorrenciaResponse toDTO(Ocorrencia o) {
        return new OcorrenciaResponse(
                o.getId(),
                o.getVeiculoPlaca(),
                o.getData(),
                o.getResponsavel(),
                o.getInstalador(),
                o.getStatus().getNome(),
                o.getTipoOcorrencia().getNome(),
                o.getDescricao(),
                o.getRastreadorId(),
                o.getMovimentacaoId(),
                o.getEquipamentoRecuperado()
        );
    }
}
