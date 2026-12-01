package com.tektra.Backend.domain.rastreador;

import com.tektra.Backend.infra.security.AuditoriaEntidade;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@EntityListeners(AuditoriaEntidade.class)
@Table(name = "rastreador")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Rastreador {

    @Id
    @Column(length = 50)
    private String id;

    @Column(length = 120)
    private String marca;

    @Column(length = 120)
    private String modelo;

    @Column(name = "data_entrada", length = 20)
    private String dataEntrada;

    @Column(length = 10)
    private String configurado;

    @Column(columnDefinition = "TEXT")
    private String observacao;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private StatusRastreador status;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "created_by", length = 120)
    private String createdBy;

    @Column(name = "updated_by", length = 120)
    private String updatedBy;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        if (this.status == null) {
            this.status = StatusRastreador.DISPONIVEL;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}