-- Adiciona campo de descrição na tabela de ocorrências para registrar detalhes
-- (ex: quais acessórios não foram devolvidos na retirada)
ALTER TABLE ocorrencia ADD COLUMN IF NOT EXISTS descricao TEXT;

-- Adiciona referência ao agendamento na tabela de movimentações
ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS agendamento_id BIGINT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'fk_movimentacao_agendamento'
    ) THEN
        ALTER TABLE movimentacoes
            ADD CONSTRAINT fk_movimentacao_agendamento
            FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE SET NULL;
    END IF;
END $$;
