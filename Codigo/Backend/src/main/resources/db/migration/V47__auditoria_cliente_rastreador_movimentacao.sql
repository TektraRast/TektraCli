-- Quem criou e quem alterou por último. Não apaga cadastro existente.
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS created_by VARCHAR(120);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS updated_by VARCHAR(120);

ALTER TABLE rastreador ADD COLUMN IF NOT EXISTS created_by VARCHAR(120);

ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS created_by VARCHAR(120);
ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS updated_by VARCHAR(120);

UPDATE clientes SET created_by = 'Sistema' WHERE created_by IS NULL;
UPDATE clientes SET updated_by = 'Sistema' WHERE updated_by IS NULL;
UPDATE rastreador SET created_by = 'Sistema' WHERE created_by IS NULL;
UPDATE movimentacoes SET created_by = 'Sistema' WHERE created_by IS NULL;
UPDATE movimentacoes SET updated_by = 'Sistema' WHERE updated_by IS NULL;
