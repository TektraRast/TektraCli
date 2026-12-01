CREATE TABLE movimentacoes (
    id BIGSERIAL PRIMARY KEY,
    rastreador_id VARCHAR(50) NOT NULL,
    tipo_operacao VARCHAR(20) NOT NULL,
    evento VARCHAR(20) NOT NULL,
    cliente VARCHAR(150) NOT NULL,
    veiculo VARCHAR(150),
    placa VARCHAR(20),
    instalador_id UUID,
    kit_id BIGINT,
    responsavel VARCHAR(120) NOT NULL,
    observacoes TEXT,
    data_operacao TIMESTAMP NOT NULL DEFAULT NOW(),
    tipo_contrato VARCHAR(20),
    duracao_meses INT,
    data_inicio_contrato DATE,
    data_fim_contrato DATE,

    CONSTRAINT fk_movimentacao_rastreador
        FOREIGN KEY (rastreador_id) REFERENCES rastreador(id),
    CONSTRAINT fk_movimentacao_instalador
        FOREIGN KEY (instalador_id) REFERENCES instaladores(id),
    CONSTRAINT fk_movimentacao_kit
        FOREIGN KEY (kit_id) REFERENCES kits(id)
);

CREATE INDEX idx_movimentacoes_rastreador_id ON movimentacoes(rastreador_id);
CREATE INDEX idx_movimentacoes_data_operacao ON movimentacoes(data_operacao);
CREATE INDEX idx_movimentacoes_tipo_operacao ON movimentacoes(tipo_operacao);
