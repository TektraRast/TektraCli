package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.correios.PacoteRastreio;
import com.tektra.Backend.repositories.PacoteRastreioRepository;
import com.tektra.Backend.services.AlertaService;
import com.tektra.Backend.services.SeuRastreioService;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.web.PageableHandlerMethodArgumentResolver;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.lang.reflect.Method;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CorreiosPacotesControllerTest {

    @Test
    void listarVemDoBancoENaoTemAgendador() throws Exception {
        for (Method method : CorreiosPacotesController.class.getDeclaredMethods()) {
            assertThat(method.getAnnotation(Scheduled.class)).isNull();
        }
        for (Method method : AlertaService.class.getDeclaredMethods()) {
            assertThat(method.getAnnotation(Scheduled.class)).isNull();
        }

        PacoteRastreio pacote = new PacoteRastreio();
        pacote.setCodigo("DM123456789BR");
        pacote.setEquipamento("Rastreador");
        pacote.setDestinatario("Cliente");
        pacote.setDataEnvio(LocalDate.of(2026, 11, 25));

        PacoteRastreioRepository repository = mock(PacoteRastreioRepository.class);
        SeuRastreioService seuRastreioService = mock(SeuRastreioService.class);
        when(repository.search(any(), any(), any()))
                .thenReturn(new PageImpl<>(List.of(pacote), PageRequest.of(0, 20), 1));

        MockMvc mvc = MockMvcBuilders.standaloneSetup(
                        new CorreiosPacotesController(repository, seuRastreioService, mock(AlertaService.class))
                )
                .setCustomArgumentResolvers(new PageableHandlerMethodArgumentResolver())
                .build();

        mvc.perform(get("/correios/pacotes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].codigo").value("DM123456789BR"));

        verify(seuRastreioService, never()).rastrear(any());
    }
}
