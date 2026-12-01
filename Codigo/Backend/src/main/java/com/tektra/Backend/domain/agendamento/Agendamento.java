package com.tektra.Backend.domain.agendamento;

import com.tektra.Backend.domain.acessorio.Acessorio;
import com.tektra.Backend.domain.equipamento.kit.Kit;
import com.tektra.Backend.domain.instalador.Instalador;
import com.tektra.Backend.domain.rastreador.Rastreador;
import com.tektra.Backend.domain.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.BatchSize;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "agendamentos")
@Getter
@Setter
@NoArgsConstructor
public class Agendamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rastreador_id")
    private Rastreador rastreador;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "acessorio_id")
    private Acessorio acessorio;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kit_id")
    private Kit kit;

    @ManyToMany
    @BatchSize(size = 50)
    @JoinTable(
            name = "agendamento_acessorios",
            joinColumns = @JoinColumn(name = "agendamento_id"),
            inverseJoinColumns = @JoinColumn(name = "acessorio_id")
    )
    private List<Acessorio> acessoriosKit = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instalador_id", nullable = false)
    private Instalador instalador;

    @Column(length = 150, nullable = false)
    private String cliente;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_agendamento", length = 20, nullable = false)
    private TipoAgendamento tipoAgendamento;

    @Enumerated(EnumType.STRING)
    @Column(length = 20, nullable = false)
    private StatusAgendamento status = StatusAgendamento.AGENDADO;

    @Column(name = "data_agendamento", nullable = false)
    private LocalDate dataAgendamento;

    @Column(name = "horario_inicio", nullable = false)
    private LocalTime horarioInicio;

    @Column(columnDefinition = "TEXT")
    private String observacoes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    private User user;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.status == null) {
            this.status = StatusAgendamento.AGENDADO;
        }
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
