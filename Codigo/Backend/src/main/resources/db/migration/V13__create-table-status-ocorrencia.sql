CREATE TABLE status_ocorrencia (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(50) UNIQUE NOT NULL
);

INSERT INTO status_ocorrencia (nome) VALUES
('EM_ANDAMENTO'),
('RESOLVIDO'),
('URGENTE');