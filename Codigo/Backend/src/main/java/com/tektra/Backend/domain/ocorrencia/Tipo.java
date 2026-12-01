package com.tektra.Backend.domain.ocorrencia;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Table(name = "tipo_ocorrencia")
@Entity(name = "TipoOcorrencia")
@Getter
@Setter
public class Tipo {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String nome;
}
