CREATE TABLE IF NOT EXISTS correios_pacotes (
  id BIGSERIAL PRIMARY KEY,
  codigo VARCHAR(32) NOT NULL UNIQUE,
  equipamento VARCHAR(160),
  destinatario VARCHAR(160),
  data_envio DATE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

