CREATE TABLE instaladores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nome_completo VARCHAR(150) NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    email VARCHAR(150),
    cep VARCHAR(9) NOT NULL,
    endereco VARCHAR(200) NOT NULL,
    numero VARCHAR(10) NOT NULL,
    complemento VARCHAR(100),
    bairro VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    estado VARCHAR(2) NOT NULL,
    valor_instalacao NUMERIC(10, 2) NOT NULL,
    valor_manutencao NUMERIC(10, 2) NOT NULL,
    valor_retirada NUMERIC(10, 2) NOT NULL,
    observacoes TEXT,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_instaladores_ativo ON instaladores(ativo);
CREATE INDEX idx_instaladores_nome_completo ON instaladores(nome_completo);
