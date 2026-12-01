CREATE TABLE tipos_acessorio (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE acessorios (
    id BIGSERIAL PRIMARY KEY,
    categoria VARCHAR(20) NOT NULL CHECK (categoria IN ('CHIP', 'GENERICO')),
    tipos_acessorio_id BIGINT REFERENCES tipos_acessorio (id) ON DELETE RESTRICT,
    operadora VARCHAR(120),
    numero_telefone VARCHAR(40),
    iccid VARCHAR(80),
    rastreador_vinculado VARCHAR(255),
    observacao TEXT,
    nome VARCHAR(255),
    modelo VARCHAR(120),
    marca VARCHAR(120),
    quantidade INTEGER
);

CREATE INDEX idx_acessorios_categoria ON acessorios (categoria);
CREATE INDEX idx_acessorios_tipos_acessorio ON acessorios (tipos_acessorio_id);

INSERT INTO tipos_acessorio (nome, ativo) VALUES
    ('Chip', TRUE),
    ('Antena', TRUE),
    ('Botão de Pânico', TRUE),
    ('Câmeras', TRUE),
    ('Chicote', TRUE),
    ('Etillômetro', TRUE),
    ('Leitores de Cartão', TRUE),
    ('Relé', TRUE),
    ('RFID', TRUE),
    ('Sensores de Fadiga', TRUE),
    ('Sirene', TRUE);
