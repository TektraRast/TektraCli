package com.tektra.Backend.domain.equipamento;

import com.tektra.Backend.domain.common.NomeAtivoEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "modelos")
@Getter
@Setter
@NoArgsConstructor
public class Modelo extends NomeAtivoEntity {

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "marca_id", nullable = false)
	private Marca marca;

	public Modelo(Marca marca, String nome, boolean ativo) {
		super(nome, ativo);
		this.marca = marca;
	}
}

