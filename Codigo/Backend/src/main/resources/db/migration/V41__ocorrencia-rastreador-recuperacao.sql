ALTER TABLE ocorrencia
    ADD COLUMN rastreador_id VARCHAR(255) NULL,
    ADD COLUMN movimentacao_id BIGINT NULL,
    ADD COLUMN equipamento_recuperado BOOLEAN NULL;

-- Status operacional NAO_RECUPERADO: equipamento não devolvido após retirada/ocorrência.
