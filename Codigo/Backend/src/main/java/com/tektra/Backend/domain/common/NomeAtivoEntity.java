package com.tektra.Backend.domain.common;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import lombok.Setter;

@MappedSuperclass
@Getter
@Setter
public abstract class NomeAtivoEntity {

	protected NomeAtivoEntity() {
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 120)
	private String nome;

	@Column(nullable = false)
	private boolean ativo = true;

	protected NomeAtivoEntity(String nome, boolean ativo) {
		this.nome = nome;
		this.ativo = ativo;
	}
}

