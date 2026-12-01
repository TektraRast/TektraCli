package com.tektra.Backend.domain.correios.dto;

import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

public class CriarPacoteRastreioRequest {
	@NotBlank
	private String codigo;
	private String equipamento;
	private String destinatario;
	private LocalDate dataEnvio;
	private String detalhes;

	public CriarPacoteRastreioRequest() {}

	public String getCodigo() {
		return codigo;
	}

	public void setCodigo(String codigo) {
		this.codigo = codigo;
	}

	public String getEquipamento() {
		return equipamento;
	}

	public void setEquipamento(String equipamento) {
		this.equipamento = equipamento;
	}

	public String getDestinatario() {
		return destinatario;
	}

	public void setDestinatario(String destinatario) {
		this.destinatario = destinatario;
	}

	public LocalDate getDataEnvio() {
		return dataEnvio;
	}

	public void setDataEnvio(LocalDate dataEnvio) {
		this.dataEnvio = dataEnvio;
	}

	public String getDetalhes() {
		return detalhes;
	}

	public void setDetalhes(String detalhes) {
		this.detalhes = detalhes;
	}
}

