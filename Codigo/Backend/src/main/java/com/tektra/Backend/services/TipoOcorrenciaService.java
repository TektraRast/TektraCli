package com.tektra.Backend.services;

import com.tektra.Backend.domain.ocorrencia.Tipo;
import com.tektra.Backend.repositories.TipoOcorrenciaRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class TipoOcorrenciaService {

    private final TipoOcorrenciaRepository repository;

    public TipoOcorrenciaService(TipoOcorrenciaRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<Tipo> listar() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Transactional
    public Tipo criar(String nomeBruto) {
        String nome = normalizarNome(nomeBruto);
        if (nome.length() < 3) {
            throw new IllegalArgumentException("Informe um nome com pelo menos 3 caracteres válidos.");
        }

        return repository.findByNome(nome)
                .orElseGet(() -> {
                    Tipo tipo = new Tipo();
                    tipo.setNome(nome);
                    try {
                        return repository.save(tipo);
                    } catch (DataIntegrityViolationException ex) {
                        return repository.findByNome(nome)
                                .orElseThrow(() -> new IllegalArgumentException("Não foi possível criar o tipo de ocorrência."));
                    }
                });
    }

    static String normalizarNome(String nome) {
        if (nome == null) {
            return "";
        }
        String semAcentos = Normalizer.normalize(nome.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return semAcentos
                .toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]+", "_")
                .replaceAll("^_+|_+$", "")
                .replaceAll("_+", "_");
    }
}
