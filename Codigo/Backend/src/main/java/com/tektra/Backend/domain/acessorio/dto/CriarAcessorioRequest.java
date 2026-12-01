package com.tektra.Backend.domain.acessorio.dto;

public class CriarAcessorioRequest {

	/** CHIP ou GENERICO */
	private String categoria;

	// Campos GENERICO
	private Long tipoAcessorioId;
	private String nome;
	private String identificador;
	private String modelo;
	private String marca;
	/** null ou 0: não se aplica; com modeloId substitui texto. */
	private Long marcaId;
	private Long modeloId;
	private String tipoDetalhe;

	// Campos CHIP
	private String operadora;
	private String numeroTelefone;
	private String iccid;
	private String rastreadorVinculado;
	private String observacao;

	public String getCategoria() {
		return categoria;
	}

	public void setCategoria(String categoria) {
		this.categoria = categoria;
	}

	public Long getTipoAcessorioId() {
		return tipoAcessorioId;
	}

	public void setTipoAcessorioId(Long tipoAcessorioId) {
		this.tipoAcessorioId = tipoAcessorioId;
	}

	public String getNome() {
		return nome;
	}

	public void setNome(String nome) {
		this.nome = nome;
	}

	public String getIdentificador() {
		return identificador;
	}

	public void setIdentificador(String identificador) {
		this.identificador = identificador;
	}

	public String getModelo() {
		return modelo;
	}

	public void setModelo(String modelo) {
		this.modelo = modelo;
	}

	public String getMarca() {
		return marca;
	}

	public void setMarca(String marca) {
		this.marca = marca;
	}

	public Long getMarcaId() {
		return marcaId;
	}

	public void setMarcaId(Long marcaId) {
		this.marcaId = marcaId;
	}

	public Long getModeloId() {
		return modeloId;
	}

	public void setModeloId(Long modeloId) {
		this.modeloId = modeloId;
	}

	public String getTipoDetalhe() {
		return tipoDetalhe;
	}

	public void setTipoDetalhe(String tipoDetalhe) {
		this.tipoDetalhe = tipoDetalhe;
	}

	public String getOperadora() {
		return operadora;
	}

	public void setOperadora(String operadora) {
		this.operadora = operadora;
	}

	public String getNumeroTelefone() {
		return numeroTelefone;
	}

	public void setNumeroTelefone(String numeroTelefone) {
		this.numeroTelefone = numeroTelefone;
	}

	public String getIccid() {
		return iccid;
	}

	public void setIccid(String iccid) {
		this.iccid = iccid;
	}

	public String getRastreadorVinculado() {
		return rastreadorVinculado;
	}

	public void setRastreadorVinculado(String rastreadorVinculado) {
		this.rastreadorVinculado = rastreadorVinculado;
	}

	public String getObservacao() {
		return observacao;
	}

	public void setObservacao(String observacao) {
		this.observacao = observacao;
	}
}

