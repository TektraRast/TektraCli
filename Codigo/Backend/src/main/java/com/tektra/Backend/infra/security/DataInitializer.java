package com.tektra.Backend.infra.security;

import com.tektra.Backend.domain.user.User;
import com.tektra.Backend.domain.user.UserRole;
import com.tektra.Backend.repositories.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Cria um administrador apenas no primeiro boot, quando ainda não há usuários.
 * Não reescreve senha de quem já existe e não registra senha no log.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger registrador = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository repositorioUsuario;
    private final PasswordEncoder codificadorSenha;

    public DataInitializer(UserRepository repositorioUsuario, PasswordEncoder codificadorSenha) {
        this.repositorioUsuario = repositorioUsuario;
        this.codificadorSenha = codificadorSenha;
    }

    @Override
    public void run(String... args) {
        if (repositorioUsuario.count() > 0) {
            registrador.info("Usuários já existem; nenhum administrador padrão foi criado ou alterado.");
            return;
        }

        User administrador = new User(
                "admin",
                "Admin",
                codificadorSenha.encode("admin123"),
                UserRole.ADMIN,
                null
        );
        repositorioUsuario.save(administrador);
        registrador.info("Administrador inicial criado porque a tabela de usuários estava vazia. A senha não é registrada no log.");
    }
}
