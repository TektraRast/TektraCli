package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.cliente.Cliente;
import com.tektra.Backend.infra.security.AuditoriaSessao;
import com.tektra.Backend.domain.cliente.ClienteRepository;
import com.tektra.Backend.domain.cliente.dto.AtualizarClienteRequest;
import com.tektra.Backend.domain.cliente.dto.ClienteResponse;
import com.tektra.Backend.domain.cliente.dto.CriarClienteRequest;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    private final ClienteRepository repository;

    public ClienteController(ClienteRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<Page<ClienteResponse>> listarTodos(
            @RequestParam(required = false) String busca,
            @RequestParam(required = false) Boolean ativo,
            @PageableDefault(size = 20, sort = "updatedAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        Page<ClienteResponse> pagina = repository.search(blankToEmpty(busca), ativo, pageable)
                .map(ClienteResponse::from);
        return ResponseEntity.ok(pagina);
    }

    @GetMapping("/metricas")
    public ResponseEntity<Map<String, Long>> metricas(@RequestParam(required = false) String busca) {
        String filtro = blankToEmpty(busca);
        long total = repository.countSearch(filtro, null);
        long ativos = repository.countSearch(filtro, true);
        long inativos = repository.countSearch(filtro, false);
        long comEmail = repository.countComEmail(filtro);
        return ResponseEntity.ok(Map.of(
                "total", total,
                "ativos", ativos,
                "inativos", inativos,
                "comEmail", comEmail
        ));
    }

    private static String blankToEmpty(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        return value.trim();
    }

    @GetMapping("/ativos")
    public ResponseEntity<List<ClienteResponse>> listarAtivos() {
        List<ClienteResponse> lista = repository.findByAtivoTrueOrderByUpdatedAtDesc()
                .stream()
                .map(ClienteResponse::from)
                .toList();
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ClienteResponse> buscarPorId(@PathVariable UUID id) {
        Cliente cliente = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente não encontrado"));
        return ResponseEntity.ok(ClienteResponse.from(cliente));
    }

    @PostMapping
    public ResponseEntity<ClienteResponse> criar(@RequestBody @Valid CriarClienteRequest request) {
        if (repository.existsByCpfCnpj(request.cpfCnpj())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "CPF/CNPJ já cadastrado");
        }

        Cliente cliente = new Cliente();
        cliente.setNome(request.nome());
        cliente.setCpfCnpj(request.cpfCnpj());
        cliente.setTelefone(request.telefone());
        cliente.setEmail(request.email());
        cliente.setCep(request.cep());
        cliente.setEndereco(request.endereco());
        cliente.setNumero(request.numero());
        cliente.setComplemento(request.complemento());
        cliente.setBairro(request.bairro());
        cliente.setCidade(request.cidade());
        cliente.setEstado(request.estado());
        String quem = AuditoriaSessao.loginOuSistema();
        cliente.setCreatedBy(quem);
        cliente.setUpdatedBy(quem);

        Cliente salvo = repository.save(cliente);
        return ResponseEntity.status(HttpStatus.CREATED).body(ClienteResponse.from(salvo));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ClienteResponse> atualizar(
            @PathVariable UUID id,
            @RequestBody @Valid AtualizarClienteRequest request
    ) {
        Cliente cliente = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente não encontrado"));

        if (repository.existsByCpfCnpjAndIdNot(request.cpfCnpj(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "CPF/CNPJ já cadastrado para outro cliente");
        }

        cliente.setNome(request.nome());
        cliente.setCpfCnpj(request.cpfCnpj());
        cliente.setTelefone(request.telefone());
        cliente.setEmail(request.email());
        cliente.setCep(request.cep());
        cliente.setEndereco(request.endereco());
        cliente.setNumero(request.numero());
        cliente.setComplemento(request.complemento());
        cliente.setBairro(request.bairro());
        cliente.setCidade(request.cidade());
        cliente.setEstado(request.estado());
        if (request.ativo() != null) cliente.setAtivo(request.ativo());
        cliente.setUpdatedBy(AuditoriaSessao.loginOuSistema());

        return ResponseEntity.ok(ClienteResponse.from(repository.save(cliente)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> desativar(@PathVariable UUID id) {
        Cliente cliente = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cliente não encontrado"));
        cliente.setAtivo(false);
        cliente.setUpdatedBy(AuditoriaSessao.loginOuSistema());
        repository.save(cliente);
        return ResponseEntity.noContent().build();
    }
}
