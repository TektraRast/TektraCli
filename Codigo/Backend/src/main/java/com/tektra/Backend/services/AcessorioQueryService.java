package com.tektra.Backend.services;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.AcessorioSpecifications;
import com.tektra.Backend.domain.acessorio.Categoria;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;
import org.springframework.data.jpa.domain.Specification;
import com.tektra.Backend.domain.acessorio.dto.ChipAcessorioResponse;
import com.tektra.Backend.domain.acessorio.dto.GenericoAcessorioResponse;
import com.tektra.Backend.domain.equipamento.Tipo;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.TipoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AcessorioQueryService {

	private final AcessorioRepository acessorioRepository;
	private final TipoRepository tipoRepository;

	public AcessorioQueryService(AcessorioRepository acessorioRepository, TipoRepository tipoRepository) {
		this.acessorioRepository = acessorioRepository;
		this.tipoRepository = tipoRepository;
	}

	private static Specification<Acessorio> aplicarFiltroStatus(StatusAcessorio status) {
		if (status == StatusAcessorio.EM_ESTOQUE) {
			return AcessorioSpecifications.disponivelNoEstoque();
		}
		return AcessorioSpecifications.comStatus(status);
	}

	private static boolean isTipoChip(Tipo tipo) {
		return tipo.getNome() != null && tipo.getNome().trim().equalsIgnoreCase("Chip");
	}

	@Transactional(readOnly = true)
	public List<ChipAcessorioResponse> listarChip(String operadora, StatusAcessorio status) {
		Specification<Acessorio> spec = AcessorioSpecifications.chipComFiltroOperadora(operadora);
		if (status != null) {
			spec = spec.and(aplicarFiltroStatus(status));
		}
		return acessorioRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by(Sort.Direction.DESC, "id"))).stream()
				.map(ChipAcessorioResponse::new)
				.toList();
	}

	@Transactional(readOnly = true)
	public List<GenericoAcessorioResponse> listarGenerico(Long tipoAcessorioId, Long id, String identificador, String modelo, String marca, StatusAcessorio status) {
		Tipo tipo = tipoRepository.findById(tipoAcessorioId).orElse(null);
		if (tipo == null || !tipo.isAtivo()) {
			return List.of();
		}
		String tipoNome = tipo.getNome();

		Specification<Acessorio> spec;
		if (isTipoChip(tipo)) {
			spec = AcessorioSpecifications.chipComFiltroOperadora(null);
		} else {
			spec = AcessorioSpecifications.genericoComFiltros(tipoAcessorioId, id, identificador, modelo, marca);
		}
		if (status != null) {
			spec = spec.and(aplicarFiltroStatus(status));
		}
		return acessorioRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by(Sort.Direction.DESC, "id"))).stream()
				.map(a -> new GenericoAcessorioResponse(a, tipoNome))
				.toList();
	}

	public static boolean isCategoriaChip(String categoriaParam) {
		return categoriaParam != null && categoriaParam.trim().equalsIgnoreCase(Categoria.CHIP.name());
	}
}
