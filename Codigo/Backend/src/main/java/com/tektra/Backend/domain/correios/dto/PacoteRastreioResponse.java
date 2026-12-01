package com.tektra.Backend.domain.correios.dto;

import com.tektra.Backend.domain.correios.PacoteRastreio;

import java.time.LocalDate;

public class PacoteRastreioResponse {
	private Long id;
	private String codigo;
	private String equipamento;
	private String destinatario;
	private LocalDate dataEnvio;
	private String detalhes;

	public PacoteRastreioResponse() {}

	public PacoteRastreioResponse(PacoteRastreio p) {
		this.id = p.getId();
		this.codigo = p.getCodigo();
		this.equipamento = p.getEquipamento();
		this.destinatario = p.getDestinatario();
		this.dataEnvio = p.getDataEnvio();
		this.detalhes = p.getDetalhes();
	}

	public Long getId() {
		return id;
	}

	public String getCodigo() {
		return codigo;
	}

	public String getEquipamento() {
		return equipamento;
	}

	public String getDestinatario() {
		return destinatario;
	}

	public LocalDate getDataEnvio() {
		return dataEnvio;
	}

	public String getDetalhes() {
		return detalhes;
	}
}

