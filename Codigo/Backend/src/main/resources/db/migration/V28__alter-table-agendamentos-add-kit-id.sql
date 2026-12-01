ALTER TABLE agendamentos
    ADD COLUMN kit_id BIGINT;

ALTER TABLE agendamentos
    ADD CONSTRAINT fk_agendamento_kit
        FOREIGN KEY (kit_id) REFERENCES kits(id);

ALTER TABLE agendamentos
    DROP CONSTRAINT chk_agendamento_equipamento;

ALTER TABLE agendamentos
    ADD CONSTRAINT chk_agendamento_equipamento
        CHECK (
            (rastreador_id IS NOT NULL AND acessorio_id IS NULL AND kit_id IS NULL)
            OR (rastreador_id IS NULL AND acessorio_id IS NOT NULL AND kit_id IS NULL)
            OR (rastreador_id IS NULL AND acessorio_id IS NULL AND kit_id IS NOT NULL)
        );

CREATE INDEX idx_agendamentos_kit_id ON agendamentos(kit_id);
