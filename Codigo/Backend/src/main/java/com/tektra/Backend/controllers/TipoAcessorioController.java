package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.acessorio.dto.TipoAcessorioRequest;
import com.tektra.Backend.domain.acessorio.dto.TipoAcessorioResponse;
import com.tektra.Backend.domain.equipamento.Tipo;
import com.tektra.Backend.repositories.TipoRepository;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/tipos-acessorio")
public class TipoAcessorioController {

	private final TipoRepository repository;

	public TipoAcessorioController(TipoRepository repository) {
		this.repository = repository;
	}

	@GetMapping
	public List<TipoAcessorioResponse> listar() {
		return repository.findAll(Sort.by(Sort.Direction.ASC, "id")).stream()
				.map(TipoAcessorioResponse::from)
				.toList();
	}

	@PostMapping
	public ResponseEntity<TipoAcessorioResponse> criar(@RequestBody @Valid TipoAcessorioRequest body) {
		var salvo = repository.save(new Tipo(body.nome(), body.ativo()));
		return ResponseEntity.status(HttpStatus.CREATED).body(TipoAcessorioResponse.from(salvo));
	}

	@PutMapping("/{id}")
	public ResponseEntity<TipoAcessorioResponse> atualizar(@PathVariable Long id, @RequestBody @Valid TipoAcessorioRequest body) {
		return repository.findById(id)
				.map(existing -> {
					existing.setNome(body.nome());
					existing.setAtivo(body.ativo());
					return ResponseEntity.ok(TipoAcessorioResponse.from(repository.save(existing)));
				})
				.orElse(ResponseEntity.notFound().build());
	}

	@DeleteMapping("/{id}")
	@Transactional
	public ResponseEntity<Void> remover(@PathVariable Long id) {
		if (!repository.existsById(id)) {
			return ResponseEntity.notFound().build();
		}
		try {
			repository.deleteById(id);
			return ResponseEntity.noContent().build();
		} catch (DataIntegrityViolationException e) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
	}
}
