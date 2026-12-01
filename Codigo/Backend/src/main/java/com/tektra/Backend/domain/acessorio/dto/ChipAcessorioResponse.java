package com.tektra.Backend.domain.acessorio.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.acessorio.StatusAcessorio;

import java.time.LocalDateTime;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class ChipAcessorioResponse {

	private final Long id;
	private final String operadora;
	private final String numeroTelefone;
	private final String iccid;
	private final String rastreadorVinculado;
	private final String observacao;
	private final String status;
	private final LocalDateTime updatedAt;
	private final String updatedBy;

	public ChipAcessorioResponse(Acessorio a) {
		this.id = a.getId();
		this.operadora = a.getOperadora();
		this.numeroTelefone = a.getNumeroTelefone();
		this.iccid = a.getIccid();
		this.rastreadorVinculado = a.getRastreadorVinculado();
		this.observacao = a.getObservacao();
		this.status = a.getStatus() != null ? a.getStatus().name() : StatusAcessorio.EM_ESTOQUE.name();
		this.updatedAt = a.getUpdatedAt();
		this.updatedBy = a.getUpdatedBy();
	}

	@JsonProperty("id")
	public Long getId() {
		return id;
	}

	@JsonProperty("operadora")
	public String getOperadora() {
		return operadora;
	}

	@JsonProperty("operadoraNome")
	public String getOperadoraNome() {
		return operadora;
	}

	@JsonProperty("numeroTelefone")
	public String getNumeroTelefone() {
		return numeroTelefone;
	}

	@JsonProperty("telefone")
	public String getTelefone() {
		return numeroTelefone;
	}

	@JsonProperty("iccid")
	public String getIccid() {
		return iccid;
	}

	@JsonProperty("numeroIccid")
	public String getNumeroIccid() {
		return iccid;
	}

	@JsonProperty("rastreadorVinculado")
	public String getRastreadorVinculado() {
		return rastreadorVinculado;
	}

	@JsonProperty("rastreador")
	public String getRastreador() {
		return rastreadorVinculado;
	}

	@JsonProperty("observacao")
	public String getObservacao() {
		return observacao;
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
