-- Rastreadores sem status operacional passam a ser tratados como disponíveis em estoque
UPDATE rastreador SET status = 'DISPONIVEL' WHERE status IS NULL;
