package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.movimentacao.Evento;
import com.tektra.Backend.domain.movimentacao.TipoOperacao;
import com.tektra.Backend.domain.movimentacao.dto.MovimentacaoRequest;
import com.tektra.Backend.domain.movimentacao.dto.MovimentacaoResponse;
import com.tektra.Backend.domain.movimentacao.dto.PagamentoInstaladorRequest;
import com.tektra.Backend.repositories.MovimentacaoRepository;
import com.tektra.Backend.services.MovimentacaoService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/movimentacoes")
public class MovimentacaoController {

    private final MovimentacaoRepository movimentacaoRepository;
    private final MovimentacaoService movimentacaoService;

    public MovimentacaoController(
            MovimentacaoRepository movimentacaoRepository,
            MovimentacaoService movimentacaoService
    ) {
        this.movimentacaoRepository = movimentacaoRepository;
        this.movimentacaoService = movimentacaoService;
    }

    @GetMapping
    public ResponseEntity<Page<MovimentacaoResponse>> listar(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim,
            @RequestParam(required = false) String tipoOperacao,
            @RequestParam(required = false) String evento,
            @RequestParam(required = false) String rastreadorId,
            @RequestParam(required = false) String cliente,
            @PageableDefault(size = 20, sort = "dataOperacao", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        LocalDateTime inicio = dataInicio != null
                ? dataInicio.atStartOfDay()
                : LocalDateTime.of(1970, 1, 1, 0, 0);
        LocalDateTime fim = dataFim != null
                ? dataFim.plusDays(1).atStartOfDay()
                : LocalDateTime.of(9999, 12, 31, 23, 59, 59);

        TipoOperacao tipoOp = null;
        if (tipoOperacao != null && !tipoOperacao.isBlank()) {
            try {
                tipoOp = TipoOperacao.valueOf(tipoOperacao.trim().toUpperCase());
            } catch (IllegalArgumentException ignored) {
            }
        }

        Evento eventoEnum = null;
        if (evento != null && !evento.isBlank()) {
            try {
                eventoEnum = Evento.valueOf(evento.trim().toUpperCase());
            } catch (IllegalArgumentException ignored) {
            }
        }

        String filtroRastreador = blankToEmpty(rastreadorId);
        String filtroCliente = blankToEmpty(cliente);

        Page<MovimentacaoResponse> pagina = movimentacaoRepository.search(
                inicio,
                fim,
                tipoOp,
                eventoEnum,
                filtroRastreador,
                filtroCliente,
                pageable
        ).map(MovimentacaoResponse::from);

        return ResponseEntity.ok(pagina);
    }

    private static String blankToEmpty(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        return value.trim();
    }

    @GetMapping("/{id}")
    public ResponseEntity<MovimentacaoResponse> buscarPorId(@PathVariable Long id) {
        return ResponseEntity.ok(movimentacaoService.buscarPorId(id));
    }

    @PostMapping
    public ResponseEntity<?> criar(@RequestBody MovimentacaoRequest req) {
        try {
            MovimentacaoResponse response = movimentacaoService.criar(req);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> atualizar(@PathVariable Long id, @RequestBody MovimentacaoRequest req) {
        try {
            return ResponseEntity.ok(movimentacaoService.atualizar(id, req));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PatchMapping("/{id}/pagamento-instalador")
    public ResponseEntity<?> registrarPagamentoInstalador(
            @PathVariable Long id,
            @RequestBody PagamentoInstaladorRequest body
    ) {
        try {
            return ResponseEntity.ok(movimentacaoService.registrarPagamentoInstalador(id, body.realizado()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        movimentacaoService.excluir(id);
        return ResponseEntity.noContent().build();
    }
}
