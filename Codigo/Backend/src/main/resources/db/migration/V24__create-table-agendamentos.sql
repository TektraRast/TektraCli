CREATE TABLE agendamentos (
    id BIGSERIAL PRIMARY KEY,
    rastreador_id VARCHAR(50),
    acessorio_id BIGINT,
    instalador_id UUID NOT NULL,
    cliente VARCHAR(150) NOT NULL,
    tipo_agendamento VARCHAR(20) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AGENDADO',
    data_agendamento DATE NOT NULL,
    horario_inicio TIME NOT NULL,
    observacoes TEXT,
    user_id UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_agendamento_rastreador
        FOREIGN KEY (rastreador_id) REFERENCES rastreador(id),
    CONSTRAINT fk_agendamento_acessorio
        FOREIGN KEY (acessorio_id) REFERENCES acessorios(id),
    CONSTRAINT fk_agendamento_instalador
        FOREIGN KEY (instalador_id) REFERENCES instaladores(id),
    CONSTRAINT fk_agendamento_user
        FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT chk_agendamento_tipo
        CHECK (tipo_agendamento IN ('INSTALACAO', 'RETIRADA', 'MANUTENCAO')),
    CONSTRAINT chk_agendamento_status
        CHECK (status IN ('AGENDADO', 'CONCLUIDO', 'CANCELADO')),
    CONSTRAINT chk_agendamento_equipamento
        CHECK (
            (rastreador_id IS NOT NULL AND acessorio_id IS NULL)
            OR (rastreador_id IS NULL AND acessorio_id IS NOT NULL)
        )
);

CREATE INDEX idx_agendamentos_data_horario ON agendamentos(data_agendamento, horario_inicio);
CREATE INDEX idx_agendamentos_rastreador_id ON agendamentos(rastreador_id);
CREATE INDEX idx_agendamentos_acessorio_id ON agendamentos(acessorio_id);
CREATE INDEX idx_agendamentos_instalador_id ON agendamentos(instalador_id);
CREATE INDEX idx_agendamentos_user_id ON agendamentos(user_id);
CREATE INDEX idx_agendamentos_tipo ON agendamentos(tipo_agendamento);
CREATE INDEX idx_agendamentos_status ON agendamentos(status);
