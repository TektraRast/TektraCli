package com.tektra.Backend.domain.ocorrencia;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Table(name = "ocorrencia")
@Entity
@Getter
@Setter
public class Ocorrencia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "veiculo_placa")
    private String veiculoPlaca;

    @Column(nullable = false)
    private LocalDate data;

    private String responsavel;

    private String instalador;

    @Column(columnDefinition = "TEXT")
    private String descricao;

    @ManyToOne
    @JoinColumn(name = "status_id", nullable = false)
    private Status status;

    @ManyToOne
    @JoinColumn(name = "tipo_ocorrencia_id", nullable = false)
    private Tipo tipoOcorrencia;

    @Column(name = "rastreador_id")
    private String rastreadorId;

    @Column(name = "movimentacao_id")
    private Long movimentacaoId;

    @Column(name = "equipamento_recuperado")
    private Boolean equipamentoRecuperado;
}
