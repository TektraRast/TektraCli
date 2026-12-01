ALTER TABLE movimentacoes
    ADD COLUMN pagamento_instalador_realizado BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN pagamento_instalador_em TIMESTAMP,
    ADD COLUMN pagamento_instalador_por VARCHAR(120);

CREATE INDEX idx_movimentacoes_instalador_pagamento_aberto
    ON movimentacoes (instalador_id)
    WHERE instalador_id IS NOT NULL AND pagamento_instalador_realizado = FALSE;
