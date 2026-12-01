CREATE TABLE ocorrencia (
  id BIGSERIAL PRIMARY KEY,
  veiculo_placa VARCHAR(20) NOT NULL,
  data DATE NOT NULL,
  responsavel VARCHAR(50),
  instalador VARCHAR(50),

  status_id INT NOT NULL,
  tipo_ocorrencia_id INT NOT NULL,

  CONSTRAINT fk_status
    FOREIGN KEY (status_id)
    REFERENCES status_ocorrencia(id),

  CONSTRAINT fk_tipo_ocorrencia
    FOREIGN KEY (tipo_ocorrencia_id)
    REFERENCES tipo_ocorrencia(id)
);