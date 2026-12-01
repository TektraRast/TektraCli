INSERT INTO users (id, name, login, password, role, telefone)
SELECT
    'b4b972a0-2b11-4cc9-a645-7dff5b7dfb63'::uuid,
    'Waltinho',
    'Waltinho',
    '$2a$10$imvTHWGX0Ys7Qm3F5v.LgOM53T/NiY44bEepkgLxSxiuw7GqKrgVy',
    'ADMIN',
    NULL
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE login = 'Waltinho'
);

