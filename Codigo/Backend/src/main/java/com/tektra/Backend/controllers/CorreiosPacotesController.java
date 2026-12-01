package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.correios.PacoteRastreio;
import com.tektra.Backend.domain.correios.dto.CriarPacoteRastreioRequest;
import com.tektra.Backend.domain.correios.dto.PacoteRastreioResponse;
import com.tektra.Backend.domain.correios.dto.RastreioCorreiosResponse;
import com.tektra.Backend.repositories.PacoteRastreioRepository;
import com.tektra.Backend.services.AlertaService;
import com.tektra.Backend.services.SeuRastreioService;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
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
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/correios/pacotes")
public class CorreiosPacotesController {
	private final PacoteRastreioRepository repository;
	private final SeuRastreioService seuRastreioService;
	private final AlertaService alertaService;

	public CorreiosPacotesController(
			PacoteRastreioRepository repository,
			SeuRastreioService seuRastreioService,
			AlertaService alertaService
	) {
		this.repository = repository;
		this.seuRastreioService = seuRastreioService;
		this.alertaService = alertaService;
	}

	private static String emptyToNull(String s) {
		if (s == null) return null;
		String t = s.trim();
		return t.isEmpty() ? null : t;
	}

	private static String emptyToEmpty(String s) {
		if (s == null) return "";
		String t = s.trim();
		return t.isEmpty() ? "" : t;
	}

	@GetMapping("/rastreio/{codigo}")
	public ResponseEntity<RastreioCorreiosResponse> rastrear(@PathVariable String codigo) {
		RastreioCorreiosResponse rastreio = seuRastreioService.rastrear(codigo);
		registrarAlertaRastreio(codigo, rastreio);
		return ResponseEntity.ok(rastreio);
	}

	@PostMapping("/rastreio/{codigo}/alerta")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void registrarAlertaRastreio(
			@PathVariable String codigo,
			@RequestBody RastreioCorreiosResponse rastreio
	) {
		repository.findByCodigoIgnoreCase(codigo)
				.ifPresent((pacote) -> alertaService.criarAlertaStatusPacote(pacote, rastreio));
	}

	@GetMapping
	public ResponseEntity<Page<PacoteRastreioResponse>> listar(
			@RequestParam(required = false) String codigo,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataEnvio,
			@PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
	) {
		String filtroCodigo = emptyToEmpty(codigo);
		Page<PacoteRastreioResponse> pagina = repository.search(filtroCodigo, dataEnvio, pageable)
				.map(PacoteRastreioResponse::new);
		return ResponseEntity.ok(pagina);
	}

	@PostMapping
	public ResponseEntity<?> criar(@RequestBody @Valid CriarPacoteRastreioRequest req) {
		String codigo = req.getCodigo() != null ? req.getCodigo().trim().toUpperCase() : "";
		if (codigo.isEmpty()) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("mensagem", "codigo é obrigatório."));
		}
		if (repository.existsByCodigoIgnoreCase(codigo)) {
			return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensagem", "Código já cadastrado."));
		}

		PacoteRastreio p = new PacoteRastreio();
		p.setCodigo(codigo);
		p.setEquipamento(req.getEquipamento() != null ? req.getEquipamento().trim() : null);
		p.setDestinatario(req.getDestinatario() != null ? req.getDestinatario().trim() : null);
		p.setDataEnvio(req.getDataEnvio());
		p.setDetalhes(emptyToNull(req.getDetalhes()));
		p.setCreatedAt(LocalDateTime.now());

		try {
			PacoteRastreio saved = repository.save(p);
			alertaService.gerarAlertasAutomaticos(false);
			return ResponseEntity.status(HttpStatus.CREATED).body(new PacoteRastreioResponse(saved));
		} catch (DataIntegrityViolationException e) {
			return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensagem", "Código já cadastrado."));
		}
	}

	@PutMapping("/{id}")
	public ResponseEntity<?> atualizar(@PathVariable Long id, @RequestBody CriarPacoteRastreioRequest req) {
		Optional<PacoteRastreio> existente = repository.findById(id);
		if (existente.isEmpty()) return ResponseEntity.notFound().build();
		PacoteRastreio p = existente.get();

		// Código do pacote não é alterado no PUT (chave estável).
		p.setEquipamento(req.getEquipamento() != null ? req.getEquipamento().trim() : null);
		p.setDestinatario(req.getDestinatario() != null ? req.getDestinatario().trim() : null);
		p.setDataEnvio(req.getDataEnvio());
		p.setDetalhes(emptyToNull(req.getDetalhes()));

		PacoteRastreio saved = repository.save(p);
		alertaService.gerarAlertasAutomaticos(false);
		return ResponseEntity.ok(new PacoteRastreioResponse(saved));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> excluir(@PathVariable Long id) {
		if (!repository.existsById(id)) return ResponseEntity.notFound().build();
		repository.deleteById(id);
		return ResponseEntity.noContent().build();
	}
}

