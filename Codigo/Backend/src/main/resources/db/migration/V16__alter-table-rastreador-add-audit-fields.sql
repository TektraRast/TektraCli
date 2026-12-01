-- Adiciona campos de auditoria na tabela rastreador
ALTER TABLE rastreador
ADD COLUMN created_at TIMESTAMP,
ADD COLUMN updated_at TIMESTAMP,
ADD COLUMN updated_by VARCHAR(120);

-- Define valores padrão para registros existentes
UPDATE rastreador
SET created_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP,
    updated_by = 'Sistema'
WHERE created_at IS NULL;
