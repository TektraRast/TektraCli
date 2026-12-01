package com.tektra.Backend.domain.equipamento.kit;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "kits")
@Getter
@Setter
@NoArgsConstructor
public class Kit {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 120)
	private String nome;

	@Column(length = 255)
	private String descricao;

	@Column(nullable = false)
	private boolean ativo = true;
}

