package com.tektra.Backend.repositories;

import com.tektra.Backend.domain.correios.PacoteRastreio;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface PacoteRastreioRepository extends JpaRepository<PacoteRastreio, Long> {

	Optional<PacoteRastreio> findByCodigoIgnoreCase(String codigo);

	boolean existsByCodigoIgnoreCase(String codigo);

	Page<PacoteRastreio> findAllByOrderByCreatedAtDesc(Pageable pageable);

	@Query("""
			SELECT p FROM PacoteRastreio p WHERE
			(:codigo = '' OR p.codigo LIKE CONCAT('%', :codigo, '%')) AND
			(:dataEnvio IS NULL OR p.dataEnvio = :dataEnvio)
			""")
	Page<PacoteRastreio> search(
			@Param("codigo") String codigo,
			@Param("dataEnvio") LocalDate dataEnvio,
			Pageable pageable
	);
}

