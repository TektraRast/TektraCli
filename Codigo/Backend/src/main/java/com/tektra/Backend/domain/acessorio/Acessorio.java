package com.tektra.Backend.domain.acessorio;

import com.tektra.Backend.domain.equipamento.Marca;
import com.tektra.Backend.domain.equipamento.Modelo;
import com.tektra.Backend.domain.equipamento.Tipo;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "acessorios")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Acessorio {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private Categoria categoria;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "tipos_acessorio_id")
	private Tipo tipoAcessorio;

	@Column(length = 120)
	private String operadora;

	@Column(name = "numero_telefone", length = 40)
	private String numeroTelefone;

	@Column(length = 80)
	private String iccid;

	@Column(name = "rastreador_vinculado", length = 255)
	private String rastreadorVinculado;

	@Enumerated(EnumType.STRING)
	@Column(length = 20)
	private StatusAcessorio status = StatusAcessorio.EM_ESTOQUE;

	@Column(columnDefinition = "TEXT")
	private String observacao;

	@Column(length = 255)
	private String nome;

	@Column(length = 120)
	private String identificador;

	@Column(length = 120)
	private String modelo;

	@Column(length = 120)
	private String marca;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "catalogo_marca_id")
	private Marca catalogoMarca;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "catalogo_modelo_id")
	private Modelo catalogoModelo;

	@Column(name = "tipo_detalhe", length = 120)
	private String tipoDetalhe;

	@Column(name = "created_at", updatable = false)
	private LocalDateTime createdAt;

	@Column(name = "updated_at")
	private LocalDateTime updatedAt;

	@Column(name = "updated_by", length = 120)
	private String updatedBy;

	@PrePersist
	protected void onCreate() {
		LocalDateTime now = LocalDateTime.now();
		if (this.createdAt == null) {
			this.createdAt = now;
		}
		this.updatedAt = now;
	}

	@PreUpdate
	protected void onUpdate() {
		this.updatedAt = LocalDateTime.now();
	}
}
