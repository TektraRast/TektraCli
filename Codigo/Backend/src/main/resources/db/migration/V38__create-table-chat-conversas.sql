CREATE TABLE IF NOT EXISTS chat_conversas (
    id BIGSERIAL PRIMARY KEY,
    jid VARCHAR(120) NOT NULL,
    pergunta TEXT NOT NULL,
    resposta TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'approved',
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_chat_conversas_status CHECK (status IN ('approved', 'rejected'))
);

CREATE INDEX IF NOT EXISTS idx_chat_conversas_jid_timestamp
    ON chat_conversas(jid, timestamp DESC, id DESC);
