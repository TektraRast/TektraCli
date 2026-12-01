-- Adiciona campo de status explícito ao rastreador
-- DISPONIVEL: cadastrado, disponível para instalação
-- AGUARDANDO_RETIRADA: contrato encerrado, aguardando retirada em campo
-- RETIRADA_AGENDADA: retirada agendada na agenda operacional
ALTER TABLE rastreador ADD COLUMN IF NOT EXISTS status VARCHAR(30);

-- Adiciona campos específicos para movimentações do tipo RETIRADA
ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS equipamento_recuperado BOOLEAN;
ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS estado_equipamento VARCHAR(100);
ALTER TABLE movimentacoes ADD COLUMN IF NOT EXISTS acessorios_devolvidos TEXT;
