package com.tektra.Backend.domain.equipamento.kit;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "kit_itens")
@Getter
@Setter
@NoArgsConstructor
public class KitItem {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "kit_id", nullable = false)
	private Kit kit;

	@Enumerated(EnumType.STRING)
	@Column(name = "tipo_item", nullable = false, length = 20)
	private KitTipoItem tipoItem;

	@Column(name = "referencia_id", nullable = false, length = 80)
	private String referenciaId;

	@Column(name = "nome_exibicao", nullable = false, length = 255)
	private String nomeExibicao;
}

