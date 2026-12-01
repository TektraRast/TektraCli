package com.tektra.Backend.domain.acessorio;

import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;

import com.tektra.Backend.domain.acessorio.StatusAcessorio;

public final class AcessorioSpecifications {

	private AcessorioSpecifications() {
	}

	public static Specification<Acessorio> chipComFiltroOperadora(String operadora) {
		return (root, query, cb) -> {
			var p = cb.equal(root.get("categoria"), Categoria.CHIP);
			if (operadora == null || operadora.isBlank()) {
				return p;
			}
			return cb.and(p, cb.like(cb.lower(root.get("operadora")), "%" + operadora.toLowerCase().trim() + "%"));
		};
	}

	public static Specification<Acessorio> comStatus(StatusAcessorio status) {
		return (root, query, cb) -> cb.equal(root.get("status"), status);
	}

	/** Em estoque: status EM_ESTOQUE ou legado (null) e sem vínculo com rastreador. */
	public static Specification<Acessorio> disponivelNoEstoque() {
		return (root, query, cb) -> {
			var statusOk = cb.or(
					cb.isNull(root.get("status")),
					cb.equal(root.get("status"), StatusAcessorio.EM_ESTOQUE)
			);
			var semVinculo = cb.or(
					cb.isNull(root.get("rastreadorVinculado")),
					cb.equal(root.get("rastreadorVinculado"), "")
			);
			return cb.and(statusOk, semVinculo);
		};
	}

	public static Specification<Acessorio> genericoComFiltros(Long tipoAcessorioId, Long id, String identificador, String modelo, String marca) {
		return (root, query, cb) -> {
			var p = cb.equal(root.get("categoria"), Categoria.GENERICO);
			var tipoJoin = root.join("tipoAcessorio", JoinType.INNER);
			p = cb.and(p, cb.equal(tipoJoin.get("id"), tipoAcessorioId));
			if (id != null) {
				p = cb.and(p, cb.equal(root.get("id"), id));
			}
			if (identificador != null && !identificador.isBlank()) {
				p = cb.and(p, cb.like(cb.lower(root.get("identificador")), "%" + identificador.toLowerCase().trim() + "%"));
			}
			if (modelo != null && !modelo.isBlank()) {
				p = cb.and(p, cb.like(cb.lower(root.get("modelo")), "%" + modelo.toLowerCase().trim() + "%"));
			}
			if (marca != null && !marca.isBlank()) {
				p = cb.and(p, cb.like(cb.lower(root.get("marca")), "%" + marca.toLowerCase().trim() + "%"));
			}
			return p;
		};
	}
}
