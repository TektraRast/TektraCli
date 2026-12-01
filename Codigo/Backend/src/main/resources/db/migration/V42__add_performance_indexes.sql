-- Índices de performance para consultas frequentes identificadas nos repositórios JPA.
-- Foco em filtros por igualdade, ordenação e FKs sem índice.

-- Rastreador: filtros por status e listagens ordenadas por id
CREATE INDEX IF NOT EXISTS idx_rastreador_status ON rastreador(status);
CREATE INDEX IF NOT EXISTS idx_rastreador_status_id ON rastreador(status, id);

-- Ocorrências: filtros por status, tipo, data e vínculos operacionais
CREATE INDEX IF NOT EXISTS idx_ocorrencia_status_id ON ocorrencia(status_id);
CREATE INDEX IF NOT EXISTS idx_ocorrencia_tipo_ocorrencia_id ON ocorrencia(tipo_ocorrencia_id);
CREATE INDEX IF NOT EXISTS idx_ocorrencia_data ON ocorrencia(data);
CREATE INDEX IF NOT EXISTS idx_ocorrencia_status_tipo ON ocorrencia(status_id, tipo_ocorrencia_id);
CREATE INDEX IF NOT EXISTS idx_ocorrencia_status_tipo_data ON ocorrencia(status_id, tipo_ocorrencia_id, data);
CREATE INDEX IF NOT EXISTS idx_ocorrencia_rastreador_id ON ocorrencia(rastreador_id)
    WHERE rastreador_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ocorrencia_movimentacao_id ON ocorrencia(movimentacao_id)
    WHERE movimentacao_id IS NOT NULL;

-- Alertas: listagem ordenada e verificações de duplicidade
CREATE INDEX IF NOT EXISTS idx_alertas_data_id ON alertas(data DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_alertas_status ON alertas(status);
CREATE INDEX IF NOT EXISTS idx_alertas_rastreador_tipo_titulo ON alertas(rastreador, tipo, titulo);
CREATE INDEX IF NOT EXISTS idx_alertas_titulo_subtitulo_rastreador_cliente
    ON alertas(titulo, subtitulo, rastreador, cliente);

-- Usuários: ordenação e busca por perfil
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Acessórios: estoque, vínculo com rastreador e filtros por categoria/tipo
CREATE INDEX IF NOT EXISTS idx_acessorios_status ON acessorios(status);
CREATE INDEX IF NOT EXISTS idx_acessorios_rastreador_vinculado ON acessorios(rastreador_vinculado)
    WHERE rastreador_vinculado IS NOT NULL AND rastreador_vinculado <> '';
CREATE INDEX IF NOT EXISTS idx_acessorios_categoria_tipo ON acessorios(categoria, tipos_acessorio_id);

-- Movimentações: histórico por rastreador, contratos, eventos e agendamentos
CREATE INDEX IF NOT EXISTS idx_movimentacoes_rastreador_data ON movimentacoes(rastreador_id, data_operacao DESC);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_rastreador_id_desc ON movimentacoes(rastreador_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_rastreador_evento_data
    ON movimentacoes(rastreador_id, evento, data_operacao);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_evento ON movimentacoes(evento);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_agendamento_id ON movimentacoes(agendamento_id)
    WHERE agendamento_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_movimentacoes_data_fim_contrato ON movimentacoes(data_fim_contrato)
    WHERE data_fim_contrato IS NOT NULL;

-- Correios: listagem e busca por data de envio
CREATE INDEX IF NOT EXISTS idx_correios_pacotes_created_at ON correios_pacotes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_correios_pacotes_data_envio ON correios_pacotes(data_envio)
    WHERE data_envio IS NOT NULL;

-- Agendamentos: consultas compostas por status/data e retirada pendente
CREATE INDEX IF NOT EXISTS idx_agendamentos_status_data ON agendamentos(status, data_agendamento);
CREATE INDEX IF NOT EXISTS idx_agendamentos_rastreador_tipo_status_data
    ON agendamentos(rastreador_id, tipo_agendamento, status, data_agendamento, horario_inicio);

-- Agendamento x acessórios: join pelo agendamento
CREATE INDEX IF NOT EXISTS idx_agendamento_acessorios_agendamento_id
    ON agendamento_acessorios(agendamento_id);

-- Kits ativos ordenados por nome
CREATE INDEX IF NOT EXISTS idx_kits_ativo_nome ON kits(ativo, nome)
    WHERE ativo = TRUE;
