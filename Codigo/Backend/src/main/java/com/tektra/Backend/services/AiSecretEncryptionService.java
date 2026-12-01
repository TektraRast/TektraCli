package com.tektra.Backend.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class AiSecretEncryptionService {

    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int GCM_IV_LENGTH = 12;
    private static final int GCM_TAG_LENGTH = 128;

    private final byte[] keyBytes;

    public AiSecretEncryptionService(@Value("${api.security.token.secret:}") String jwtSecret) {
        if (jwtSecret == null || jwtSecret.isBlank()) {
            throw new IllegalStateException(
                    "A variável JWT_SECRET não está definida. "
                            + "Coloque JWT_SECRET em Codigo/Backend/.env e reinicie o backend."
            );
        }

        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            String derivedSecret = jwtSecret.trim() + ":ai-config";
            this.keyBytes = digest.digest(derivedSecret.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao preparar segredo de criptografia da IA.", e);
        }
    }

    public boolean isConfigured() {
        return keyBytes != null && keyBytes.length > 0;
    }

    public String encrypt(String plainText) {
        requireEncryptionKey();
        try {
            byte[] iv = new byte[GCM_IV_LENGTH];
            new SecureRandom().nextBytes(iv);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(keyBytes, "AES"), new GCMParameterSpec(GCM_TAG_LENGTH, iv));
            byte[] encrypted = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));

            ByteBuffer buffer = ByteBuffer.allocate(iv.length + encrypted.length);
            buffer.put(iv);
            buffer.put(encrypted);
            return Base64.getEncoder().encodeToString(buffer.array());
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao criptografar chave da IA.", e);
        }
    }

    public String decrypt(String cipherText) {
        requireEncryptionKey();
        try {
            byte[] decoded = Base64.getDecoder().decode(cipherText);
            ByteBuffer buffer = ByteBuffer.wrap(decoded);
            byte[] iv = new byte[GCM_IV_LENGTH];
            buffer.get(iv);
            byte[] encrypted = new byte[buffer.remaining()];
            buffer.get(encrypted);

            Cipher cipher = Cipher.getInstance(ALGORITHM);
            cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(keyBytes, "AES"), new GCMParameterSpec(GCM_TAG_LENGTH, iv));
            byte[] plain = cipher.doFinal(encrypted);
            return new String(plain, StandardCharsets.UTF_8);
        } catch (Exception e) {
            throw new IllegalStateException(
                    "Não foi possível ler a chave da IA salva. Cadastre novamente no modal do chat "
                            + "(pode ter sido criptografada com outro JWT_SECRET).",
                    e
            );
        }
    }

    private void requireEncryptionKey() {
        if (!isConfigured()) {
            throw new IllegalStateException(
                    "Configure JWT_SECRET no .env do backend para salvar ou usar a chave da IA."
            );
        }
    }
}
