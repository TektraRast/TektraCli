CREATE TABLE kits (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    descricao VARCHAR(255),
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE kit_itens (
    id BIGSERIAL PRIMARY KEY,
    kit_id BIGINT NOT NULL REFERENCES kits(id) ON DELETE CASCADE,
    tipo_item VARCHAR(20) NOT NULL CHECK (tipo_item IN ('RASTREADOR', 'ACESSORIO')),
    referencia_id VARCHAR(80) NOT NULL,
    nome_exibicao VARCHAR(255) NOT NULL
);

CREATE INDEX idx_kit_itens_kit_id ON kit_itens(kit_id);
CREATE INDEX idx_kit_itens_tipo_item ON kit_itens(tipo_item);

