package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.equipamento.Modelo;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ModeloRepository extends JpaRepository<Modelo, Long> {
	List<Modelo> findByMarcaId(Long marcaId, Sort sort);

	/** Evita LazyInitializationException e garante marcaId/marcaNome no DTO. */
	@Query("SELECT DISTINCT m FROM Modelo m JOIN FETCH m.marca ORDER BY m.nome ASC")
	List<Modelo> findAllWithMarca();

	@Query("SELECT DISTINCT m FROM Modelo m JOIN FETCH m.marca WHERE m.marca.id = :marcaId ORDER BY m.nome ASC")
	List<Modelo> findAllByMarcaIdWithMarca(@Param("marcaId") Long marcaId);
}

