ALTER TABLE acessorios
    ADD COLUMN IF NOT EXISTS catalogo_marca_id BIGINT REFERENCES marcas (id) ON DELETE SET NULL;

ALTER TABLE acessorios
    ADD COLUMN IF NOT EXISTS catalogo_modelo_id BIGINT REFERENCES modelos (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_acessorios_catalogo_marca ON acessorios (catalogo_marca_id);
CREATE INDEX IF NOT EXISTS idx_acessorios_catalogo_modelo ON acessorios (catalogo_modelo_id);

UPDATE acessorios a
SET catalogo_marca_id = m.id
FROM marcas m
WHERE a.categoria = 'GENERICO'
  AND a.marca IS NOT NULL
  AND trim(a.marca) <> ''
  AND lower(trim(a.marca)) <> lower('Não se aplica')
  AND lower(trim(m.nome)) = lower(trim(a.marca));

UPDATE acessorios a
SET catalogo_modelo_id = mo.id
FROM modelos mo
WHERE a.categoria = 'GENERICO'
  AND a.catalogo_marca_id IS NOT NULL
  AND mo.marca_id = a.catalogo_marca_id
  AND a.modelo IS NOT NULL
  AND trim(a.modelo) <> ''
  AND lower(trim(a.modelo)) <> lower('Não se aplica')
  AND lower(trim(mo.nome)) = lower(trim(a.modelo));
ALTER TABLE acessorios
    ADD COLUMN IF NOT EXISTS catalogo_marca_id BIGINT REFERENCES marcas (id) ON DELETE SET NULL;

ALTER TABLE acessorios
    ADD COLUMN IF NOT EXISTS catalogo_modelo_id BIGINT REFERENCES modelos (id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_acessorios_catalogo_marca ON acessorios (catalogo_marca_id);
CREATE INDEX IF NOT EXISTS idx_acessorios_catalogo_modelo ON acessorios (catalogo_modelo_id);

UPDATE acessorios a
SET catalogo_marca_id = m.id
FROM marcas m
WHERE a.categoria = 'GENERICO'
  AND a.marca IS NOT NULL
  AND trim(a.marca) <> ''
  AND lower(trim(a.marca)) <> lower('Não se aplica')
  AND lower(trim(m.nome)) = lower(trim(a.marca));

UPDATE acessorios a
SET catalogo_modelo_id = mo.id
FROM modelos mo
WHERE a.categoria = 'GENERICO'
  AND a.catalogo_marca_id IS NOT NULL
  AND mo.marca_id = a.catalogo_marca_id
  AND a.modelo IS NOT NULL
  AND trim(a.modelo) <> ''
  AND lower(trim(a.modelo)) <> lower('Não se aplica')
  AND lower(trim(mo.nome)) = lower(trim(a.modelo));
