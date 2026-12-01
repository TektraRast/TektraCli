package com.tektra.Backend.domain.alerta.dto;

import java.time.LocalDateTime;

public record AlertaResponseDTO(
        Long id,
        String prioridade,
        String titulo,
        String subtitulo,
        String rastreador,
        String veiculo,
        String cliente,
        String tipo,
        LocalDateTime data,
        String status
) {
}
