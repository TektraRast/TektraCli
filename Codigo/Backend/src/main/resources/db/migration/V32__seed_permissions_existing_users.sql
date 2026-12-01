INSERT INTO user_screen_permissions (user_id, permission_key)
SELECT u.id, keys.permission_key
FROM users u
CROSS JOIN (
    VALUES
        ('dashboard'),
        ('chat'),
        ('rastreadores'),
        ('acessorios'),
        ('equipamentos_gerenciar'),
        ('movimentacoes'),
        ('agendamentos'),
        ('correios'),
        ('instaladores'),
        ('clientes'),
        ('alertas'),
        ('ocorrencias'),
        ('monitoramento')
) AS keys(permission_key)
WHERE u.role = 'USER'
ON CONFLICT DO NOTHING;
