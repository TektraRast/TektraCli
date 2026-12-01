package com.tektra.Backend.domain.equipamento;

import com.tektra.Backend.domain.common.NomeAtivoEntity;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "tipos")
@Getter
@Setter
@NoArgsConstructor
public class Tipo extends NomeAtivoEntity {

	public Tipo(String nome, boolean ativo) {
		super(nome, ativo);
	}
}

