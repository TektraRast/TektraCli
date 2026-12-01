package com.tektra.Backend.services;

import com.tektra.Backend.domain.acessorio.Categoria;
import com.tektra.Backend.domain.equipamento.dto.EquipamentoOpcaoResponse;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.repositories.AcessorioRepository;
import com.tektra.Backend.repositories.KitRepository;
import com.tektra.Backend.repositories.RastreadorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

@Service
public class EquipamentoOpcaoService {

    private final RastreadorRepository rastreadorRepository;
    private final AcessorioRepository acessorioRepository;
    private final KitRepository kitRepository;

    public EquipamentoOpcaoService(
            RastreadorRepository rastreadorRepository,
            AcessorioRepository acessorioRepository,
            KitRepository kitRepository
    ) {
        this.rastreadorRepository = rastreadorRepository;
        this.acessorioRepository = acessorioRepository;
        this.kitRepository = kitRepository;
    }

    @Transactional(readOnly = true)
    public List<EquipamentoOpcaoResponse> listarRastreadoresAgrupados() {
        List<EquipamentoOpcaoResponse> opcoes = new ArrayList<>();

        for (Object[] linha : acessorioRepository.findCamposOpcao()) {
            opcoes.add(toAcessorioOpcao(linha));
        }
        for (Kit kit : kitRepository.findByAtivoTrueOrderByNomeAsc()) {
            opcoes.add(toKitOpcao(kit));
        }
        for (Object[] linha : rastreadorRepository.findCamposOpcao()) {
            opcoes.add(toRastreadorOpcao(linha));
        }

        return opcoes.stream()
                .sorted(Comparator
                        .comparing(EquipamentoOpcaoResponse::tipo, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(EquipamentoOpcaoResponse::label, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    private EquipamentoOpcaoResponse toRastreadorOpcao(Object[] linha) {
        String id = String.valueOf(linha[0]);
        String marca = normalizarTexto(asString(linha[1]), "Sem marca");
        String modelo = normalizarTexto(asString(linha[2]), "Sem modelo");
        String label = marca + " " + modelo + " - " + id;
        return new EquipamentoOpcaoResponse("Rastreadores", id, label);
    }

    private EquipamentoOpcaoResponse toAcessorioOpcao(Object[] linha) {
        String nome = normalizarTexto(asString(linha[2]), null);
        String identificador = normalizarTexto(asString(linha[3]), null);
        String iccid = normalizarTexto(asString(linha[4]), null);
        String tipo = normalizarTexto(asString(linha[5]), null);
        if (tipo == null && linha[1] instanceof Categoria categoria) {
            tipo = categoria.name();
        } else if (tipo == null && linha[1] != null) {
            tipo = linha[1].toString();
        }

        String label = Stream.of(primeiroTexto(tipo, nome, identificador, "Acessório"), iccid)
                .filter((value) -> value != null && !value.isBlank())
                .reduce((a, b) -> a + " - " + b)
                .orElse("Acessório");

        return new EquipamentoOpcaoResponse("Acessórios", String.valueOf(linha[0]), label);
    }

    private EquipamentoOpcaoResponse toKitOpcao(Kit kit) {
        String nome = normalizarTexto(kit.getNome(), "Kit");
        String descricao = normalizarTexto(kit.getDescricao(), null);
        String label = Stream.of(nome, descricao)
                .filter((value) -> value != null && !value.isBlank())
                .reduce((a, b) -> a + " - " + b)
                .orElse("Kit");

        return new EquipamentoOpcaoResponse("Kits", String.valueOf(kit.getId()), label);
    }

    private String asString(Object value) {
        return value == null ? null : value.toString();
    }

    private String normalizarTexto(String value, String fallback) {
        return value != null && !value.isBlank() ? value.trim() : fallback;
    }

    private String primeiroTexto(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return "";
    }
}
