package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.alerta.dto.AlertaResponseDTO;
import com.tektra.Backend.services.AlertaService;
import org.junit.jupiter.api.Test;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AlertaControllerTest {

    @Test
    void listarNaoDependeDeAgendador() throws Exception {
        for (Method method : AlertaService.class.getDeclaredMethods()) {
            assertThat(method.getAnnotation(Scheduled.class)).isNull();
        }

        AlertaService service = mock(AlertaService.class);
        when(service.listarAlertas(false)).thenReturn(List.of(new AlertaResponseDTO(
                1L,
                "Informativo",
                "Estoque baixo",
                "",
                "DEMO-R-001",
                "-",
                "Cliente",
                "Estoque",
                LocalDateTime.of(2026, 11, 25, 10, 0),
                "Novo"
        )));

        MockMvc mockMvc = MockMvcBuilders.standaloneSetup(new AlertaController(service)).build();
        mockMvc.perform(get("/alertas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titulo").value("Estoque baixo"));
        verify(service).listarAlertas(false);
    }
}
