-- Status operacional EM_MANUTENCAO: equipamento em manutenção (indisponível para instalação/venda até conclusão)
UPDATE rastreador r
SET status = 'EM_MANUTENCAO'
WHERE r.status = 'EM_USO'
  AND r.id IN (
    SELECT sub.rastreador_id
    FROM (
      SELECT DISTINCT ON (m.rastreador_id) m.rastreador_id, m.evento
      FROM movimentacoes m
      ORDER BY m.rastreador_id, m.data_operacao DESC, m.id DESC
    ) sub
    WHERE sub.evento = 'MANUTENCAO'
  );
