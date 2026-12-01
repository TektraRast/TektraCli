package com.tektra.Backend.domain.cliente;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ClienteRepository extends JpaRepository<Cliente, UUID> {

    List<Cliente> findByAtivoTrueOrderByUpdatedAtDesc();

    List<Cliente> findByAtivoTrueOrderByNomeAsc();

    long countByAtivoTrue();

    long countByAtivoFalse();

    @Query("""
            SELECT c FROM Cliente c WHERE
            (:busca = '' OR c.nome LIKE CONCAT('%', :busca, '%')
                OR c.cpfCnpj LIKE CONCAT('%', :busca, '%')
                OR c.email LIKE CONCAT('%', :busca, '%')) AND
            (:ativo IS NULL OR c.ativo = :ativo)
            """)
    Page<Cliente> search(
            @Param("busca") String busca,
            @Param("ativo") Boolean ativo,
            Pageable pageable
    );

    @Query("""
            SELECT COUNT(c) FROM Cliente c WHERE
            (:busca = '' OR c.nome LIKE CONCAT('%', :busca, '%')
                OR c.cpfCnpj LIKE CONCAT('%', :busca, '%')
                OR c.email LIKE CONCAT('%', :busca, '%')) AND
            (:ativo IS NULL OR c.ativo = :ativo)
            """)
    long countSearch(@Param("busca") String busca, @Param("ativo") Boolean ativo);

    @Query("""
            SELECT COUNT(c) FROM Cliente c WHERE
            c.email IS NOT NULL AND TRIM(c.email) <> '' AND
            (:busca = '' OR c.nome LIKE CONCAT('%', :busca, '%')
                OR c.cpfCnpj LIKE CONCAT('%', :busca, '%')
                OR c.email LIKE CONCAT('%', :busca, '%'))
            """)
    long countComEmail(@Param("busca") String busca);

    boolean existsByCpfCnpj(String cpfCnpj);

    boolean existsByCpfCnpjAndIdNot(String cpfCnpj, UUID id);

    Optional<Cliente> findByCpfCnpj(String cpfCnpj);
}
