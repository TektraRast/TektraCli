CREATE TABLE clientes (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    nome        VARCHAR(200) NOT NULL,
    cpf_cnpj    VARCHAR(18)  NOT NULL UNIQUE,
    telefone    VARCHAR(20),
    email       VARCHAR(150),
    cep         VARCHAR(9),
    endereco    VARCHAR(200),
    numero      VARCHAR(10),
    complemento VARCHAR(100),
    bairro      VARCHAR(100),
    cidade      VARCHAR(100),
    estado      VARCHAR(2),
    ativo       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP    NOT NULL,
    updated_at  TIMESTAMP    NOT NULL
);

CREATE INDEX idx_clientes_cpf_cnpj ON clientes(cpf_cnpj);
CREATE INDEX idx_clientes_nome     ON clientes(nome);
CREATE INDEX idx_clientes_ativo    ON clientes(ativo);
