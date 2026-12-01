package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.acessorio.dto.ChipAcessorioResponse;
import com.tektra.Backend.domain.acessorio.dto.CriarAcessorioRequest;
import com.tektra.Backend.domain.acessorio.dto.GenericoAcessorioResponse;
import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.Categoria;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;
import com.tektra.Backend.domain.equipamento.Marca;
import com.tektra.Backend.domain.equipamento.Modelo;
import com.tektra.Backend.domain.equipamento.Tipo;
import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.MarcaRepository;
import com.tektra.Backend.repositories.ModeloRepository;
import com.tektra.Backend.repositories.TipoRepository;
import com.tektra.Backend.services.AcessorioQueryService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/acessorios")
public class AcessorioController {

	private static final String MARCA_MODELO_NAO_SE_APLICA = "Não se aplica";

	private final AcessorioQueryService acessorioQueryService;
	private final AcessorioRepository acessorioRepository;
	private final TipoRepository tipoRepository;
	private final MarcaRepository marcaRepository;
	private final ModeloRepository modeloRepository;

	public AcessorioController(
			AcessorioQueryService acessorioQueryService,
			AcessorioRepository acessorioRepository,
			TipoRepository tipoRepository,
			MarcaRepository marcaRepository,
			ModeloRepository modeloRepository
	) {
		this.acessorioQueryService = acessorioQueryService;
		this.acessorioRepository = acessorioRepository;
		this.tipoRepository = tipoRepository;
		this.marcaRepository = marcaRepository;
		this.modeloRepository = modeloRepository;
	}

	private static boolean marcaModeloIdNaoSeAplica(Long id) {
		return id == null || id == 0L;
	}

	/** Mensagem de erro ou vazio se ok. */
	private Optional<String> aplicarMarcaModeloGenerico(Acessorio a, CriarAcessorioRequest req) {
		Long reqMarcaId = req.getMarcaId();
		Long reqModeloId = req.getModeloId();
		boolean porId = reqMarcaId != null || reqModeloId != null;

		if (!porId) {
			String mar = req.getMarca() != null ? req.getMarca().trim() : "";
			String mod = req.getModelo() != null ? req.getModelo().trim() : "";
			a.setMarca(mar.isEmpty() ? MARCA_MODELO_NAO_SE_APLICA : mar);
			a.setModelo(mod.isEmpty() ? MARCA_MODELO_NAO_SE_APLICA : mod);
			a.setCatalogoMarca(null);
			a.setCatalogoModelo(null);
			return Optional.empty();
		}

		Long marcaIdEff = reqMarcaId;
		if (!marcaModeloIdNaoSeAplica(reqModeloId) && marcaIdEff == null) {
			Optional<Modelo> moInfer = modeloRepository.findById(reqModeloId);
			if (moInfer.isEmpty()) {
				return Optional.of("modeloId não encontrado.");
			}
			marcaIdEff = moInfer.get().getMarca().getId();
		}

		if (marcaModeloIdNaoSeAplica(marcaIdEff)) {
			a.setCatalogoMarca(null);
			a.setMarca(MARCA_MODELO_NAO_SE_APLICA);
			a.setCatalogoModelo(null);
			a.setModelo(MARCA_MODELO_NAO_SE_APLICA);
			return Optional.empty();
		}

		if (reqMarcaId != null && !reqMarcaId.equals(marcaIdEff)) {
			return Optional.of("marcaId não coincide com o modelo informado.");
		}

		Optional<Marca> marcaOpt = marcaRepository.findById(marcaIdEff);
		if (marcaOpt.isEmpty()) {
			return Optional.of("marcaId não encontrado.");
		}
		Marca mar = marcaOpt.get();
		a.setCatalogoMarca(mar);
		a.setMarca(mar.getNome());

		if (marcaModeloIdNaoSeAplica(reqModeloId)) {
			a.setCatalogoModelo(null);
			a.setModelo(MARCA_MODELO_NAO_SE_APLICA);
			return Optional.empty();
		}

		Optional<Modelo> modeloOpt = modeloRepository.findById(reqModeloId);
		if (modeloOpt.isEmpty()) {
			return Optional.of("modeloId não encontrado.");
		}
		Modelo mo = modeloOpt.get();
		if (mo.getMarca() == null || !mo.getMarca().getId().equals(mar.getId())) {
			return Optional.of("modeloId não pertence à marca informada.");
		}
		a.setCatalogoModelo(mo);
		a.setModelo(mo.getNome());
		return Optional.empty();
	}

	@GetMapping
	public ResponseEntity<?> listar(
			@RequestParam(required = false) String categoria,
			@RequestParam(required = false) Long tipoAcessorioId,
			@RequestParam(required = false) String operadora,
			@RequestParam(required = false) Long id,
			@RequestParam(required = false) String identificador,
			@RequestParam(required = false) String modelo,
			@RequestParam(required = false) String marca,
			@RequestParam(required = false) String status
	) {
		StatusAcessorio statusEnum = null;
		if (status != null && !status.isBlank()) {
			try {
				statusEnum = StatusAcessorio.valueOf(status.trim().toUpperCase());
			} catch (IllegalArgumentException ignored) {
			}
		}
		boolean chip = AcessorioQueryService.isCategoriaChip(categoria);
		if (chip) {
			List<ChipAcessorioResponse> lista = acessorioQueryService.listarChip(operadora, statusEnum);
			return ResponseEntity.ok(lista);
		}
		if (tipoAcessorioId != null) {
			List<GenericoAcessorioResponse> lista = acessorioQueryService.listarGenerico(tipoAcessorioId, id, identificador, modelo, marca, statusEnum);
			return ResponseEntity.ok(lista);
		}
		return ResponseEntity.badRequest()
				.body(Map.of("mensagem", "Informe categoria=CHIP ou tipoAcessorioId"));
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<?> excluir(@PathVariable Long id) {
		if (isFuncionario(obterUsuarioLogado())) {
			return ResponseEntity.status(HttpStatus.FORBIDDEN)
					.body(Map.of("mensagem", "Funcionários não podem excluir acessórios."));
		}
		if (!acessorioRepository.existsById(id)) {
			return ResponseEntity.notFound().build();
		}
		acessorioRepository.deleteById(id);
		return ResponseEntity.noContent().build();
	}

	@PostMapping
	public ResponseEntity<?> criar(@RequestBody CriarAcessorioRequest req) {
		String catRaw = req.getCategoria() != null ? req.getCategoria().trim().toUpperCase() : "";
		Categoria cat;
		try {
			cat = Categoria.valueOf(catRaw);
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "categoria inválida. Use CHIP ou GENERICO."));
		}

		Acessorio a = new Acessorio();
		a.setCategoria(cat);

		if (cat == Categoria.CHIP) {
			String operadora = req.getOperadora() != null ? req.getOperadora().trim() : "";
			String numeroTelefone = req.getNumeroTelefone() != null ? req.getNumeroTelefone().trim() : "";
			String iccid = req.getIccid() != null ? req.getIccid().trim() : "";
			if (operadora.isEmpty() || numeroTelefone.isEmpty() || iccid.isEmpty()) {
				return ResponseEntity.status(HttpStatus.BAD_REQUEST)
						.body(Map.of("mensagem", "Operadora, número de telefone e ICCID são obrigatórios."));
			}
			a.setOperadora(operadora);
			a.setNumeroTelefone(numeroTelefone);
			a.setIccid(iccid);
			a.setRastreadorVinculado(req.getRastreadorVinculado());
			a.setObservacao(req.getObservacao());
			a.setTipoAcessorio(null);
			a.setNome(null);
			a.setModelo(null);
			a.setMarca(null);
			a.setCatalogoMarca(null);
			a.setCatalogoModelo(null);
			a.setTipoDetalhe(null);
			aplicarAuditoria(a);

			Acessorio saved = acessorioRepository.save(a);
			return ResponseEntity.status(HttpStatus.CREATED).body(new ChipAcessorioResponse(saved));
		}

		// Categoria GENERICO
		if (req.getTipoAcessorioId() == null) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "tipoAcessorioId é obrigatório para GENERICO."));
		}
		Optional<Tipo> tipoOpt = tipoRepository.findById(req.getTipoAcessorioId());
		if (tipoOpt.isEmpty()) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "tipoAcessorioId não encontrado."));
		}
		String nome = req.getNome() != null ? req.getNome().trim() : "";
		if (nome.isEmpty()) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "nome é obrigatório para GENERICO."));
		}
		String identificador = req.getIdentificador() != null ? req.getIdentificador().trim() : "";
		if (!identificador.isEmpty() && !identificador.equalsIgnoreCase(MARCA_MODELO_NAO_SE_APLICA)) {
			identificador = identificador.toUpperCase();
		}

		a.setTipoAcessorio(tipoOpt.get());
		a.setNome(nome);
		a.setIdentificador(identificador.isEmpty() ? MARCA_MODELO_NAO_SE_APLICA : identificador);
		Optional<String> marcaModeloErro = aplicarMarcaModeloGenerico(a, req);
		if (marcaModeloErro.isPresent()) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", marcaModeloErro.get()));
		}
		a.setTipoDetalhe(req.getTipoDetalhe());
		a.setOperadora(null);
		a.setNumeroTelefone(null);
		a.setIccid(null);
		a.setRastreadorVinculado(null);
		a.setObservacao(null);
		aplicarAuditoria(a);

		Acessorio saved = acessorioRepository.save(a);
		return ResponseEntity.status(HttpStatus.CREATED)
				.body(new GenericoAcessorioResponse(saved, tipoOpt.get().getNome()));
	}

	@PutMapping("/{id}")
	public ResponseEntity<?> atualizar(@PathVariable Long id, @RequestBody CriarAcessorioRequest req) {
		Optional<Acessorio> existente = acessorioRepository.findById(id);
		if (existente.isEmpty()) {
			return ResponseEntity.notFound().build();
		}
		Acessorio a = existente.get();

		String catRaw = req.getCategoria() != null ? req.getCategoria().trim().toUpperCase() : "";
		Categoria cat;
		try {
			cat = Categoria.valueOf(catRaw);
		} catch (Exception e) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "categoria inválida. Use CHIP ou GENERICO."));
		}
		if (a.getCategoria() != cat) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "Não é permitido alterar a categoria do acessório."));
		}

		if (cat == Categoria.CHIP) {
			String operadora = req.getOperadora() != null ? req.getOperadora().trim() : "";
			String numeroTelefone = req.getNumeroTelefone() != null ? req.getNumeroTelefone().trim() : "";
			String iccid = req.getIccid() != null ? req.getIccid().trim() : "";
			if (operadora.isEmpty() || numeroTelefone.isEmpty() || iccid.isEmpty()) {
				return ResponseEntity.status(HttpStatus.BAD_REQUEST)
						.body(Map.of("mensagem", "Operadora, número de telefone e ICCID são obrigatórios."));
			}
			a.setOperadora(operadora);
			a.setNumeroTelefone(numeroTelefone);
			a.setIccid(iccid);
			a.setRastreadorVinculado(req.getRastreadorVinculado());
			a.setObservacao(req.getObservacao());
			a.setTipoAcessorio(null);
			a.setNome(null);
			a.setModelo(null);
			a.setMarca(null);
			a.setCatalogoMarca(null);
			a.setCatalogoModelo(null);
			a.setTipoDetalhe(null);
			aplicarAuditoria(a);
			Acessorio saved = acessorioRepository.save(a);
			return ResponseEntity.ok(new ChipAcessorioResponse(saved));
		}

		if (req.getTipoAcessorioId() == null) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "tipoAcessorioId é obrigatório para GENERICO."));
		}
		Optional<Tipo> tipoOpt = tipoRepository.findById(req.getTipoAcessorioId());
		if (tipoOpt.isEmpty()) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "tipoAcessorioId não encontrado."));
		}
		String nome = req.getNome() != null ? req.getNome().trim() : "";
		if (nome.isEmpty()) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", "nome é obrigatório para GENERICO."));
		}
		String identificador = req.getIdentificador() != null ? req.getIdentificador().trim() : "";
		if (!identificador.isEmpty() && !identificador.equalsIgnoreCase(MARCA_MODELO_NAO_SE_APLICA)) {
			identificador = identificador.toUpperCase();
		}

		a.setTipoAcessorio(tipoOpt.get());
		a.setNome(nome);
		a.setIdentificador(identificador.isEmpty() ? MARCA_MODELO_NAO_SE_APLICA : identificador);
		Optional<String> marcaModeloErro = aplicarMarcaModeloGenerico(a, req);
		if (marcaModeloErro.isPresent()) {
			return ResponseEntity.status(HttpStatus.BAD_REQUEST)
					.body(Map.of("mensagem", marcaModeloErro.get()));
		}
		a.setTipoDetalhe(req.getTipoDetalhe());
		a.setOperadora(null);
		a.setNumeroTelefone(null);
		a.setIccid(null);
		a.setRastreadorVinculado(null);
		a.setObservacao(null);
		aplicarAuditoria(a);
		Acessorio saved = acessorioRepository.save(a);
		return ResponseEntity.ok(new GenericoAcessorioResponse(saved, tipoOpt.get().getNome()));
	}

	private void aplicarAuditoria(Acessorio acessorio) {
		User user = obterUsuarioLogado();
		acessorio.setUpdatedBy(user != null ? user.getName() : "Sistema");
	}

	private User obterUsuarioLogado() {
		try {
			Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
			if (authentication != null && authentication.getPrincipal() instanceof User user) {
				return user;
			}
		} catch (Exception ignored) {
		}
		return null;
	}

	private boolean isFuncionario(User user) {
		return user != null && user.getRole() == UserRole.USER;
	}
}
