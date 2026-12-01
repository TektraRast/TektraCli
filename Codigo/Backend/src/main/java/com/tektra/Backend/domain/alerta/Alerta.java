package com.tektra.Backend.domain.alerta;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Table(name = "alertas")
@Entity(name = "alertas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(of = "id")
public class Alerta {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String prioridade;

    @Column(nullable = false, length = 255)
    private String titulo;

    @Column(length = 500)
    private String subtitulo;

    @Column(length = 255)
    private String rastreador;

    @Column(length = 255)
    private String veiculo;

    @Column(length = 255)
    private String cliente;

    @Column(nullable = false, length = 50)
    private String tipo;

    @Column(nullable = false)
    private LocalDateTime data;

    @Column(nullable = false, length = 50)
    private String status;
}
