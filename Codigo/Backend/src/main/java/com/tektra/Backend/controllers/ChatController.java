package com.tektra.Backend.controllers;

import com.tektra.Backend.domain.chat.dto.*;
import com.tektra.Backend.services.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping("/config")
    public ResponseEntity<AiConfigResponse> obterConfig() {
        return ResponseEntity.ok(chatService.obterConfig());
    }

    @PutMapping("/config")
    public ResponseEntity<AiConfigResponse> salvarConfig(@RequestBody @Valid AiConfigRequest request) {
        return ResponseEntity.ok(chatService.salvarConfig(request));
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<ChatSessionResponse>> listarSessoes() {
        return ResponseEntity.ok(chatService.listarSessoes());
    }

    @PostMapping("/sessions")
    public ResponseEntity<ChatSessionResponse> criarSessao() {
        ChatSessionResponse created = chatService.criarSessao();
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/sessions/{id}/messages")
    public ResponseEntity<List<ChatMessageResponse>> listarMensagens(@PathVariable UUID id) {
        return ResponseEntity.ok(chatService.listarMensagens(id));
    }

    @DeleteMapping("/sessions/{id}/messages")
    public ResponseEntity<Void> limparMensagens(@PathVariable UUID id) {
        chatService.limparConversa(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/sessions/{id}")
    public ResponseEntity<Void> excluirSessao(@PathVariable UUID id) {
        chatService.excluirSessao(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/sessions/{id}/messages")
    public ResponseEntity<SendChatMessageResponse> enviarMensagem(
            @PathVariable UUID id,
            @RequestBody @Valid SendChatMessageRequest request
    ) {
        return ResponseEntity.ok(chatService.enviarMensagem(id, request));
    }
}
