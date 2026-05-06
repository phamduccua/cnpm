package com.example.demo.controller;

import com.example.demo.entity.UsersEntity;
import com.example.demo.model.dto.ChatDTO;
import com.example.demo.model.response.ChatMessageResponse;
import com.example.demo.model.response.ChatSessionResponse;
import com.example.demo.model.response.ChatSessionSummaryResponse;
import com.example.demo.service.ChatService;
import com.example.demo.utils.ExtarctUserUtils;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/chat")
@RequiredArgsConstructor
public class ChatController {
    private final ChatService chatService;
    private final ExtarctUserUtils extarctUserUtils;

    /**
     * POST /chat — Gửi tin nhắn, nhận câu trả lời từ AI
     */
    @PostMapping
    public ResponseEntity<?> chat(@RequestBody ChatDTO chatDTO, HttpServletRequest request) {
        try {
            UsersEntity currentUser = extarctUserUtils.extract(request);
            ChatMessageResponse answer = chatService.chat(chatDTO, currentUser.getId());
            return ResponseEntity.ok().body(answer);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * GET /chat/history — Lấy danh sách các cuộc hội thoại của user (chỉ metadata, không kèm messages)
     */
    @GetMapping("/history")
    public ResponseEntity<?> getHistory(HttpServletRequest request) {
        try {
            UsersEntity currentUser = extarctUserUtils.extract(request);
            List<ChatSessionSummaryResponse> history = chatService.getHistory(currentUser.getId());
            return ResponseEntity.ok().body(history);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * GET /chat/history/{sessionId} — Lấy toàn bộ messages của 1 cuộc hội thoại
     */
    @GetMapping("/history/{sessionId}")
    public ResponseEntity<?> getSessionMessages(@PathVariable Long sessionId, HttpServletRequest request) {
        try {
            UsersEntity currentUser = extarctUserUtils.extract(request);
            List<ChatMessageResponse> messages = chatService.getSessionMessages(sessionId, currentUser.getId());
            return ResponseEntity.ok().body(messages);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * GET /chat/session/{sessionId} — Lấy chi tiết 1 phiên chat
     */
    @GetMapping("/session/{sessionId}")
    public ResponseEntity<?> getSession(@PathVariable Long sessionId, HttpServletRequest request) {
        try {
            UsersEntity currentUser = extarctUserUtils.extract(request);
            ChatSessionResponse session = chatService.getSession(sessionId, currentUser.getId());
            return ResponseEntity.ok().body(session);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    /**
     * DELETE /chat/session/{sessionId} — Xóa phiên chat
     */
    @DeleteMapping("/session/{sessionId}")
    public ResponseEntity<?> deleteSession(@PathVariable Long sessionId, HttpServletRequest request) {
        try {
            UsersEntity currentUser = extarctUserUtils.extract(request);
            chatService.deleteSession(sessionId, currentUser.getId());
            return ResponseEntity.ok().body("Đã xóa phiên chat thành công");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
