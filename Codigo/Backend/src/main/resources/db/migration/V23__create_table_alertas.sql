CREATE TABLE alertas (
    id BIGSERIAL PRIMARY KEY,
    prioridade VARCHAR(50) NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    subtitulo VARCHAR(500),
    rastreador VARCHAR(255),
    veiculo VARCHAR(255),
    cliente VARCHAR(255),
    tipo VARCHAR(50) NOT NULL,
    data TIMESTAMP NOT NULL,
    status VARCHAR(50) NOT NULL
);
