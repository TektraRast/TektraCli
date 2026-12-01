package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.equipamento.Marca;
import com.tektra.Backend.domain.equipamento.Modelo;
import com.tektra.Backend.domain.equipamento.Tipo;
import com.tektra.Backend.domain.equipamento.dto.CatalogoKitOpcaoResponse;
import com.tektra.Backend.domain.equipamento.dto.CatalogoKitResponse;
import com.tektra.Backend.domain.equipamento.dto.CatalogoAcessorioResponse;
import com.tektra.Backend.domain.equipamento.dto.KitItemRequest;
import com.tektra.Backend.domain.equipamento.dto.KitItemResponse;
import com.tektra.Backend.domain.equipamento.dto.KitRequest;
import com.tektra.Backend.domain.equipamento.dto.KitResponse;
import com.tektra.Backend.domain.equipamento.dto.MarcaRequest;
import com.tektra.Backend.domain.equipamento.dto.MarcaResponse;
import com.tektra.Backend.domain.equipamento.dto.ModeloRequest;
import com.tektra.Backend.domain.equipamento.dto.ModeloResponse;
import com.tektra.Backend.domain.equipamento.dto.TipoAcessorioResumoResponse;
import com.tektra.Backend.domain.equipamento.dto.TipoRequest;
import com.tektra.Backend.domain.equipamento.dto.TipoResponse;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.domain.equipamento.kit.KitItem;
import com.tektra.Backend.domain.equipamento.kit.KitTipoItem;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.KitItemRepository;
import com.tektra.Backend.repositories.KitRepository;
import com.tektra.Backend.repositories.MarcaRepository;
import com.tektra.Backend.repositories.ModeloRepository;
import com.tektra.Backend.repositories.TipoRepository;
import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.Categoria;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/equipamentos/gerenciar")
public class EquipamentoGerenciamentoController {
	private final MarcaRepository marcas;
	private final ModeloRepository modelos;
	private final TipoRepository tipos;
	private final AcessorioRepository acessorios;
	private final KitRepository kits;
	private final KitItemRepository kitItens;

	public EquipamentoGerenciamentoController(
			MarcaRepository marcas,
			ModeloRepository modelos,
			TipoRepository tipos,
			AcessorioRepository acessorios,
			KitRepository kits,
			KitItemRepository kitItens
	) {
		this.marcas = marcas;
		this.modelos = modelos;
		this.tipos = tipos;
		this.acessorios = acessorios;
		this.kits = kits;
		this.kitItens = kitItens;
	}

	/** Marcas e modelos ordenados para formulários. */
	@GetMapping("/catalogo-acessorios")
	public CatalogoAcessorioResponse catalogoParaAcessorios() {
		Sort sort = Sort.by(Sort.Direction.ASC, "nome");
		List<MarcaResponse> listaMarcas = marcas.findAll(sort).stream()
				.map(MarcaResponse::from)
				.toList();
		List<ModeloResponse> listaModelos = modelos.findAllWithMarca().stream()
				.map(ModeloResponse::from)
				.toList();
		return new CatalogoAcessorioResponse(listaMarcas, listaModelos);
	}

	// —— Marcas ——
	@GetMapping("/marcas")
	public List<MarcaResponse> listarMarcas() {
		return marcas.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
				.map(MarcaResponse::from)
				.toList();
	}

	@PostMapping("/marcas")
	public ResponseEntity<MarcaResponse> criarMarca(@RequestBody @Valid MarcaRequest body) {
		var salvo = marcas.save(new Marca(body.nome(), body.ativo()));
		return ResponseEntity.status(HttpStatus.CREATED).body(MarcaResponse.from(salvo));
	}

	@PutMapping("/marcas/{id}")
	@Transactional
	public ResponseEntity<MarcaResponse> atualizarMarca(
			@PathVariable Long id,
			@RequestBody @Valid MarcaRequest body
	) {
		return marcas.findById(id)
				.map(existing -> {
					boolean eraAtiva = existing.isAtivo();
					existing.setNome(body.nome());
					existing.setAtivo(body.ativo());
					
					// Regra de negócio: Se a marca está sendo inativada, inativa todos os modelos atrelados
					if (eraAtiva && !body.ativo()) {
						List<Modelo> modelosDaMarca = modelos.findByMarcaId(id, Sort.unsorted());
						for (Modelo modelo : modelosDaMarca) {
							if (modelo.isAtivo()) {
								modelo.setAtivo(false);
								modelos.save(modelo);
							}
						}
					}
					
					return ResponseEntity.ok(MarcaResponse.from(marcas.save(existing)));
				})
				.orElse(ResponseEntity.notFound().build());
	}

	@DeleteMapping("/marcas/{id}")
	@Transactional
	public ResponseEntity<Void> removerMarca(@PathVariable Long id) {
		if (!marcas.existsById(id)) return ResponseEntity.notFound().build();
		try {
			marcas.deleteById(id);
			return ResponseEntity.noContent().build();
		} catch (DataIntegrityViolationException e) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
	}

	// —— Modelos ——
	@GetMapping("/modelos")
	public List<ModeloResponse> listarModelos(@RequestParam(required = false) Long marcaId) {
		List<Modelo> list = marcaId != null ? modelos.findAllByMarcaIdWithMarca(marcaId) : modelos.findAllWithMarca();
		return list.stream()
				.sorted((a, b) -> Long.compare(b.getId(), a.getId()))
				.map(ModeloResponse::from)
				.toList();
	}

	@PostMapping("/modelos")
	public ResponseEntity<?> criarModelo(@RequestBody @Valid ModeloRequest body) {
		Optional<Marca> marcaOpt = marcas.findById(body.marcaId());
		if (marcaOpt.isEmpty()) return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
		var salvo = modelos.save(new Modelo(marcaOpt.get(), body.nome(), body.ativo()));
		return ResponseEntity.status(HttpStatus.CREATED).body(ModeloResponse.from(salvo));
	}

	@PutMapping("/modelos/{id}")
	public ResponseEntity<?> atualizarModelo(@PathVariable Long id, @RequestBody @Valid ModeloRequest body) {
		Optional<Modelo> existente = modelos.findById(id);
		if (existente.isEmpty()) return ResponseEntity.notFound().build();
		Optional<Marca> marcaOpt = marcas.findById(body.marcaId());
		if (marcaOpt.isEmpty()) return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();

		Modelo m = existente.get();
		m.setMarca(marcaOpt.get());
		m.setNome(body.nome());
		m.setAtivo(body.ativo());
		return ResponseEntity.ok(ModeloResponse.from(modelos.save(m)));
	}

	@DeleteMapping("/modelos/{id}")
	@Transactional
	public ResponseEntity<Void> removerModelo(@PathVariable Long id) {
		if (!modelos.existsById(id)) return ResponseEntity.notFound().build();
		try {
			modelos.deleteById(id);
			return ResponseEntity.noContent().build();
		} catch (DataIntegrityViolationException e) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
	}

	// —— Tipos ——
	@GetMapping("/tipos")
	public List<TipoResponse> listarTipos() {
		return tipos.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
				.map(TipoResponse::from)
				.toList();
	}

	@PostMapping("/tipos")
	public ResponseEntity<TipoResponse> criarTipo(@RequestBody @Valid TipoRequest body) {
		var salvo = tipos.save(new Tipo(body.nome(), body.ativo()));
		return ResponseEntity.status(HttpStatus.CREATED).body(TipoResponse.from(salvo));
	}

	@PutMapping("/tipos/{id}")
	public ResponseEntity<TipoResponse> atualizarTipo(@PathVariable Long id, @RequestBody @Valid TipoRequest body) {
		return tipos.findById(id)
				.map(existing -> {
					existing.setNome(body.nome());
					existing.setAtivo(body.ativo());
					return ResponseEntity.ok(TipoResponse.from(tipos.save(existing)));
				})
				.orElse(ResponseEntity.notFound().build());
	}

	@DeleteMapping("/tipos/{id}")
	@Transactional
	public ResponseEntity<Void> removerTipo(@PathVariable Long id) {
		if (!tipos.existsById(id)) return ResponseEntity.notFound().build();
		try {
			tipos.deleteById(id);
			return ResponseEntity.noContent().build();
		} catch (DataIntegrityViolationException e) {
			return ResponseEntity.status(HttpStatus.CONFLICT).build();
		}
	}

	@GetMapping("/tipos-acessorio/resumo")
	public List<TipoAcessorioResumoResponse> listarResumoTiposAcessorio() {
		List<Tipo> tiposAcessorio = tipos.findAll(Sort.by(Sort.Direction.DESC, "id"));
		List<Acessorio> todosAcessorios = acessorios.findAll(Sort.by(Sort.Direction.ASC, "id"));
		Map<Long, List<Acessorio>> agrupadoPorTipoId = todosAcessorios.stream()
				.filter(a -> a.getCategoria() == Categoria.GENERICO && a.getTipoAcessorio() != null)
				.collect(Collectors.groupingBy(a -> a.getTipoAcessorio().getId()));

		List<String> operadorasChip = todosAcessorios.stream()
				.filter(a -> a.getCategoria() == Categoria.CHIP)
				.map(Acessorio::getOperadora)
				.filter(v -> v != null && !v.trim().isEmpty())
				.map(String::trim)
				.distinct()
				.sorted(String::compareToIgnoreCase)
				.toList();

		return tiposAcessorio.stream().map(t -> {
			boolean isChip = "chip".equalsIgnoreCase(t.getNome());
			List<String> cadastrosPadrao;
			long total;
			if (isChip) {
				cadastrosPadrao = operadorasChip;
				total = operadorasChip.size();
			} else {
				List<Acessorio> doTipo = agrupadoPorTipoId.getOrDefault(t.getId(), List.of());
				cadastrosPadrao = doTipo.stream()
						.map(Acessorio::getNome)
						.filter(v -> v != null && !v.trim().isEmpty())
						.map(String::trim)
						.distinct()
						.sorted(String::compareToIgnoreCase)
						.toList();
				total = doTipo.size();
			}
			return new TipoAcessorioResumoResponse(
					t.getId(),
					t.getNome(),
					t.isAtivo(),
					total,
					cadastrosPadrao
			);
		}).toList();
	}

	@GetMapping("/kits/catalogo")
	public CatalogoKitResponse catalogoParaKits() {
		List<CatalogoKitOpcaoResponse> marcasCatalogo = marcas.findAll(Sort.by(Sort.Direction.ASC, "nome"))
				.stream()
				.filter(Marca::isAtivo)
				.map(r -> new CatalogoKitOpcaoResponse(
						String.valueOf(r.getId()),
						r.getNome()
				))
				.toList();

		List<CatalogoKitOpcaoResponse> modelosCatalogo = modelos.findAllWithMarca()
				.stream()
				.filter(a -> a.isAtivo() && a.getMarca() != null && a.getMarca().isAtivo())
				.map(a -> new CatalogoKitOpcaoResponse(
						a.getMarca().getId() + ":" + a.getId(),
						a.getMarca().getNome() + " - " + a.getNome()
				))
				.toList();

		List<CatalogoKitOpcaoResponse> tiposAcessorioCatalogo = tipos.findAll(Sort.by(Sort.Direction.ASC, "nome"))
				.stream()
				.filter(Tipo::isAtivo)
				.map(t -> new CatalogoKitOpcaoResponse(
						String.valueOf(t.getId()),
						t.getNome()
				))
				.toList();

		return new CatalogoKitResponse(marcasCatalogo, modelosCatalogo, tiposAcessorioCatalogo);
	}

	@GetMapping("/kits")
	public List<KitResponse> listarKits() {
		return kits.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
				.map(this::toKitResponse)
				.toList();
	}

	@PostMapping("/kits")
	@Transactional
	public ResponseEntity<?> criarKit(@RequestBody @Valid KitRequest body) {
		Optional<String> validacaoErro = validarItensKit(body.itens());
		if (validacaoErro.isPresent()) {
			return ResponseEntity.badRequest().body(Map.of("mensagem", validacaoErro.get()));
		}

		Kit novo = new Kit();
		novo.setNome(body.nome().trim());
		novo.setDescricao(body.descricao());
		novo.setAtivo(body.ativo());
		Kit salvo = kits.save(novo);
		salvarItensKit(salvo, body.itens());
		return ResponseEntity.status(HttpStatus.CREATED).body(toKitResponse(salvo));
	}

	@PutMapping("/kits/{id}")
	@Transactional
	public ResponseEntity<?> atualizarKit(@PathVariable Long id, @RequestBody @Valid KitRequest body) {
		Optional<Kit> existente = kits.findById(id);
		if (existente.isEmpty()) {
			return ResponseEntity.notFound().build();
		}
		Optional<String> validacaoErro = validarItensKit(body.itens());
		if (validacaoErro.isPresent()) {
			return ResponseEntity.badRequest().body(Map.of("mensagem", validacaoErro.get()));
		}
		Kit kit = existente.get();
		kit.setNome(body.nome().trim());
		kit.setDescricao(body.descricao());
		kit.setAtivo(body.ativo());
		kits.save(kit);
		kitItens.deleteByKitId(kit.getId());
		salvarItensKit(kit, body.itens());
		return ResponseEntity.ok(toKitResponse(kit));
	}

	@DeleteMapping("/kits/{id}")
	@Transactional
	public ResponseEntity<Void> removerKit(@PathVariable Long id) {
		if (!kits.existsById(id)) return ResponseEntity.notFound().build();
		kitItens.deleteByKitId(id);
		kits.deleteById(id);
		return ResponseEntity.noContent().build();
	}

	private Optional<String> validarItensKit(List<KitItemRequest> itensReq) {
		if (itensReq == null || itensReq.isEmpty()) {
			return Optional.of("Um kit deve conter ao menos um item.");
		}
		return Optional.empty();
	}

	private void salvarItensKit(Kit kit, List<KitItemRequest> itensReq) {
		List<KitItem> entidades = new ArrayList<>();
		for (KitItemRequest itemReq : itensReq) {
			KitItem item = new KitItem();
			item.setKit(kit);
			item.setTipoItem(KitTipoItem.valueOf(itemReq.tipoItem()));
			item.setReferenciaId(itemReq.referenciaId().trim());
			item.setNomeExibicao(itemReq.nomeExibicao().trim());
			entidades.add(item);
		}
		kitItens.saveAll(entidades);
	}

	private KitResponse toKitResponse(Kit kit) {
		List<KitItemResponse> itens = kitItens.findByKitIdOrderByIdAsc(kit.getId()).stream()
				.filter(this::kitItemAtivo)
				.map(KitItemResponse::from)
				.toList();
		return KitResponse.from(kit, itens);
	}

	private boolean kitItemAtivo(KitItem item) {
		if (item.getTipoItem() == KitTipoItem.RASTREADOR) {
			Long modeloId = parseModeloIdKit(item.getReferenciaId());
			if (modeloId == null) return false;
			return modelos.findById(modeloId)
					.map(modelo -> modelo.isAtivo() && modelo.getMarca() != null && modelo.getMarca().isAtivo())
					.orElse(false);
		}

		if (item.getTipoItem() == KitTipoItem.ACESSORIO) {
			try {
				Long tipoId = Long.valueOf(item.getReferenciaId());
				return tipos.findById(tipoId)
						.map(Tipo::isAtivo)
						.orElse(false);
			} catch (NumberFormatException e) {
				return false;
			}
		}

		return false;
	}

	private Long parseModeloIdKit(String referenciaId) {
		if (referenciaId == null || referenciaId.isBlank()) return null;
		String[] partes = referenciaId.split(":");
		String modeloIdRaw = partes.length > 1 ? partes[1] : partes[0];
		try {
			return Long.valueOf(modeloIdRaw);
		} catch (NumberFormatException e) {
			return null;
		}
	}

}

