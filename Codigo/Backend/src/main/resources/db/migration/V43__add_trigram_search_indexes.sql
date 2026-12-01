-- Busca textual com LIKE '%texto%' acelerada via pg_trgm + índices GIN.
-- Compatível com PostgreSQL local e Neon (extensão disponível no schema public).

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Rastreador: busca por id, marca e modelo
CREATE INDEX IF NOT EXISTS idx_rastreador_id_trgm
    ON rastreador USING gin (id gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_rastreador_marca_trgm
    ON rastreador USING gin (marca gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_rastreador_modelo_trgm
    ON rastreador USING gin (modelo gin_trgm_ops);

-- Clientes: busca por nome, cpf/cnpj e email (JPQL usa LOWER)
CREATE INDEX IF NOT EXISTS idx_clientes_nome_trgm
    ON clientes USING gin (lower(nome) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_clientes_cpf_cnpj_trgm
    ON clientes USING gin (lower(cpf_cnpj) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_clientes_email_trgm
    ON clientes USING gin (lower(email) gin_trgm_ops)
    WHERE email IS NOT NULL;

-- Movimentações: busca por rastreador e cliente
CREATE INDEX IF NOT EXISTS idx_movimentacoes_rastreador_id_trgm
    ON movimentacoes USING gin (rastreador_id gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_cliente_trgm
    ON movimentacoes USING gin (lower(cliente) gin_trgm_ops);

-- Usuários: busca por nome e login
CREATE INDEX IF NOT EXISTS idx_users_name_trgm
    ON users USING gin (lower(name) gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_users_login_trgm
    ON users USING gin (lower(login) gin_trgm_ops);

-- Correios: busca por código de rastreio
CREATE INDEX IF NOT EXISTS idx_correios_pacotes_codigo_trgm
    ON correios_pacotes USING gin (codigo gin_trgm_ops);
