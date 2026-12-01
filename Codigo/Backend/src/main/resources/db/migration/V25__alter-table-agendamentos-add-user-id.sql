ALTER TABLE agendamentos
ADD COLUMN IF NOT EXISTS user_id UUID;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'fk_agendamento_user'
    ) THEN
        ALTER TABLE agendamentos
        ADD CONSTRAINT fk_agendamento_user
            FOREIGN KEY (user_id) REFERENCES users(id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_agendamentos_user_id ON agendamentos(user_id);

ALTER TABLE agendamentos
ALTER COLUMN user_id SET NOT NULL;
