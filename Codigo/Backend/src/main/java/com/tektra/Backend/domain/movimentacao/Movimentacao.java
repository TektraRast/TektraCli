package com.tektra.Backend.domain.movimentacao;

import com.tektra.Backend.domain.agendamento.Agendamento;
import com.tektra.Backend.infra.security.AuditoriaEntidade;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.domain.instalador.Instalador;
import com.tektra.Backend.domain.rastreador.Rastreador;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@EntityListeners(AuditoriaEntidade.class)
@Table(name = "movimentacoes")
@Getter
@Setter
@NoArgsConstructor
public class Movimentacao {
    private static final ZoneId TIME_ZONE_SP = ZoneId.of("America/Sao_Paulo");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rastreador_id", nullable = false)
    private Rastreador rastreador;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_operacao", length = 20, nullable = false)
    private TipoOperacao tipoOperacao;

    @Enumerated(EnumType.STRING)
    @Column(length = 20, nullable = false)
    private Evento evento;

    @Column(length = 150, nullable = false)
    private String cliente;

    @Column(length = 150)
    private String veiculo;

    @Column(length = 20)
    private String placa;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instalador_id")
    private Instalador instalador;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kit_id")
    private Kit kit;

    @Column(length = 120, nullable = false)
    private String responsavel;

    @Column(columnDefinition = "TEXT")
    private String observacoes;

    @Column(name = "data_operacao", nullable = false)
    private LocalDateTime dataOperacao;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_contrato", length = 20)
    private TipoContrato tipoContrato;

    @Column(name = "duracao_meses")
    private Integer duracaoMeses;

    @Column(name = "data_inicio_contrato")
    private LocalDate dataInicioContrato;

    @Column(name = "data_fim_contrato")
    private LocalDate dataFimContrato;

    @Column(name = "equipamento_recuperado")
    private Boolean equipamentoRecuperado;

    @Column(name = "estado_equipamento", length = 100)
    private String estadoEquipamento;

    @Column(name = "acessorios_devolvidos", columnDefinition = "TEXT")
    private String acessoriosDevolvidos;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agendamento_id")
    private Agendamento agendamento;

    @Column(name = "pagamento_instalador_realizado", nullable = false)
    private Boolean pagamentoInstaladorRealizado = false;

    @Column(name = "pagamento_instalador_em")
    private LocalDateTime pagamentoInstaladorEm;

    @Column(name = "pagamento_instalador_por", length = 120)
    private String pagamentoInstaladorPor;

    @Column(name = "created_by", length = 120)
    private String createdBy;

    @Column(name = "updated_by", length = 120)
    private String updatedBy;

    @PrePersist
    protected void onCreate() {
        if (this.dataOperacao == null) {
            this.dataOperacao = LocalDateTime.now(TIME_ZONE_SP);
        }
        if (this.pagamentoInstaladorRealizado == null) {
            this.pagamentoInstaladorRealizado = false;
        }
    }
}
