CREATE TABLE agendamento_acessorios (
    agendamento_id BIGINT NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
    acessorio_id BIGINT NOT NULL REFERENCES acessorios(id),
    PRIMARY KEY (agendamento_id, acessorio_id)
);

ALTER TABLE agendamentos
    DROP CONSTRAINT chk_agendamento_equipamento;

ALTER TABLE agendamentos
    ADD CONSTRAINT chk_agendamento_equipamento
        CHECK (
            (
                kit_id IS NULL
                AND (
                    (rastreador_id IS NOT NULL AND acessorio_id IS NULL)
                    OR (rastreador_id IS NULL AND acessorio_id IS NOT NULL)
                )
            )
            OR (
                kit_id IS NOT NULL
                AND acessorio_id IS NULL
            )
        );

CREATE INDEX idx_agendamento_acessorios_acessorio_id ON agendamento_acessorios(acessorio_id);
