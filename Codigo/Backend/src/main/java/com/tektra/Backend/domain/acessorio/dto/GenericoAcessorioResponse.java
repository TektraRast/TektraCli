package com.tektra.Backend.domain.acessorio.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.Categoria;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;

import java.time.LocalDateTime;

public class GenericoAcessorioResponse {

	private final Long id;
	private final String nome;
	private final String identificador;
	private final String modelo;
	private final String marca;
	private final Long marcaId;
	private final Long modeloId;
	private final String tipoDetalhe;
	private final String tipo;
	private final String status;
	private final LocalDateTime updatedAt;
	private final String updatedBy;

	public GenericoAcessorioResponse(Acessorio a, String tipoNome) {
		this.id = a.getId();
		if (a.getCategoria() == Categoria.CHIP) {
			String op = a.getOperadora() != null ? a.getOperadora().trim() : "";
			String tel = a.getNumeroTelefone() != null ? a.getNumeroTelefone().trim() : "";
			String icc = a.getIccid() != null ? a.getIccid().trim() : "";
			this.nome = !op.isEmpty() && !tel.isEmpty() ? op + " — " + tel : (!icc.isEmpty() ? icc : "Chip");
			this.identificador = !icc.isEmpty() ? icc : tel;
			this.modelo = "";
			this.marca = op;
		} else {
			this.nome = a.getNome();
			this.identificador = a.getIdentificador();
			this.modelo = a.getModelo();
			this.marca = a.getMarca();
		}
		this.marcaId = a.getCatalogoMarca() != null ? a.getCatalogoMarca().getId() : 0L;
		this.modeloId = a.getCatalogoModelo() != null ? a.getCatalogoModelo().getId() : 0L;
		this.tipoDetalhe = a.getTipoDetalhe();
		this.tipo = tipoNome;
		this.status = a.getStatus() != null ? a.getStatus().name() : StatusAcessorio.EM_ESTOQUE.name();
		this.updatedAt = a.getUpdatedAt();
		this.updatedBy = a.getUpdatedBy();
	}

	@JsonProperty("id")
	public Long getId() {
		return id;
	}

	@JsonProperty("nome")
	public String getNome() {
		return nome;
	}

	@JsonProperty("identificador")
	public String getIdentificador() {
		return identificador;
	}

	@JsonProperty("modelo")
	public String getModelo() {
		return modelo;
	}

	@JsonProperty("marca")
	public String getMarca() {
		return marca;
	}

	@JsonProperty("marcaId")
	public Long getMarcaId() {
		return marcaId;
	}

	@JsonProperty("modeloId")
	public Long getModeloId() {
		return modeloId;
	}

	@JsonProperty("tipoDetalhe")
	public String getTipoDetalhe() {
		return tipoDetalhe;
	}

	@JsonProperty("tipo")
	public String getTipo() {
		return tipo;
	}

	@JsonProperty("tipoNome")
	public String getTipoNome() {
		return tipo;
	}

	@JsonProperty("status")
	public String getStatus() {
		return status;
	}

	@JsonProperty("updatedAt")
	public LocalDateTime getUpdatedAt() {
		return updatedAt;
	}

	@JsonProperty("updatedBy")
	public String getUpdatedBy() {
		return updatedBy;
	}
}
