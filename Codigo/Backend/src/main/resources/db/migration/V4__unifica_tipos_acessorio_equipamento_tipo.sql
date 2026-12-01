-- Unifica tipos de acessório (tipos_acessorio) na tabela tipos.

-- Normaliza nomes legados (V2 antigo: acessorio / tipo_acessorio / tipo_acessorio_id)
DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'acessorio')
	   AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'acessorios') THEN
		ALTER TABLE acessorio RENAME TO acessorios;
	END IF;
END $$;

DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tipo_acessorio')
	   AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tipos_acessorio') THEN
		ALTER TABLE tipo_acessorio RENAME TO tipos_acessorio;
	END IF;
END $$;

DO $$
BEGIN
	IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'acessorios' AND column_name = 'tipo_acessorio_id')
	   AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'acessorios' AND column_name = 'tipos_acessorio_id') THEN
		ALTER TABLE acessorios RENAME COLUMN tipo_acessorio_id TO tipos_acessorio_id;
	END IF;
END $$;

ALTER TABLE acessorios DROP CONSTRAINT IF EXISTS acessorio_tipo_acessorio_id_fkey;
ALTER TABLE acessorios DROP CONSTRAINT IF EXISTS acessorios_tipo_acessorio_id_fkey;

INSERT INTO tipos (nome, ativo)
SELECT ta.nome, ta.ativo
FROM tipos_acessorio ta
WHERE NOT EXISTS (
    SELECT 1 FROM tipos t WHERE t.nome = ta.nome
);

ALTER TABLE acessorios ADD COLUMN IF NOT EXISTS tipos_id BIGINT;

UPDATE acessorios a
SET tipos_id = t.id
FROM tipos_acessorio ta
JOIN tipos t ON t.nome = ta.nome
WHERE a.tipos_acessorio_id = ta.id;

ALTER TABLE acessorios DROP CONSTRAINT IF EXISTS acessorios_tipos_acessorio_id_fkey;
ALTER TABLE acessorios DROP COLUMN IF EXISTS tipos_acessorio_id;

ALTER TABLE acessorios RENAME COLUMN tipos_id TO tipos_acessorio_id;

ALTER TABLE acessorios
    ADD CONSTRAINT acessorios_tipos_acessorio_id_fkey
    FOREIGN KEY (tipos_acessorio_id) REFERENCES tipos (id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_acessorios_tipos_acessorio ON acessorios (tipos_acessorio_id);

DROP TABLE IF EXISTS tipos_acessorio;
