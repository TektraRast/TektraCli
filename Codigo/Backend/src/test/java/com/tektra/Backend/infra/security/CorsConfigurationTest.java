package com.tektra.Backend.infra.security;

import com.tektra.Backend.controllers.HealthController;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.filter.CorsFilter;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CorsConfigurationTest {

    @Test
    void padraoAceitaLocalhostE127() throws Exception {
        String properties = Files.readString(Path.of("src/main/resources/application.properties"));
        assertThat(properties).contains(
                "cors.allowed-origins=${CORS_ALLOWED_ORIGINS:http://localhost:5173,http://127.0.0.1:5173}"
        );

        MockMvc localhost = mockMvc("http://localhost:5173,http://127.0.0.1:5173");
        localhost.perform(options("/health")
                        .header(HttpHeaders.ORIGIN, "http://localhost:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:5173"));

        MockMvc loopback = mockMvc("http://localhost:5173,http://127.0.0.1:5173");
        loopback.perform(options("/health")
                        .header(HttpHeaders.ORIGIN, "http://127.0.0.1:5173")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://127.0.0.1:5173"));
    }

    @Test
    void origemDesconhecidaNaoEntraNaLista() {
        SecurityConfigurations configurations = configuracao("http://localhost:5173,http://127.0.0.1:5173");
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/health");
        CorsConfiguration cors = configurations.corsConfigurationSource().getCorsConfiguration(request);
        assertThat(cors).isNotNull();
        assertThat(cors.getAllowedOrigins())
                .containsExactly("http://localhost:5173", "http://127.0.0.1:5173")
                .doesNotContain("*");
    }

    private static MockMvc mockMvc(String origins) {
        return MockMvcBuilders.standaloneSetup(new HealthController())
                .addFilters(new CorsFilter(configuracao(origins).corsConfigurationSource()))
                .build();
    }

    private static SecurityConfigurations configuracao(String origins) {
        SecurityConfigurations configurations = new SecurityConfigurations();
        ReflectionTestUtils.setField(configurations, "corsAllowedOrigins", origins);
        return configurations;
    }
}
