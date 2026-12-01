ALTER TABLE acessorios
ADD COLUMN created_at TIMESTAMP,
ADD COLUMN updated_at TIMESTAMP,
ADD COLUMN updated_by VARCHAR(120);

UPDATE acessorios
SET created_at = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP,
    updated_by = 'Sistema'
WHERE created_at IS NULL;
