package com.tektra.Backend.domain.ocorrencia;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
@Table(name = "status_ocorrencia")
@Entity
@Getter
@Setter
public class Status {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String nome;
}
