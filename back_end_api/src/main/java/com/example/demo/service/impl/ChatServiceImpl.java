package com.example.demo.service.impl;

import com.example.demo.entity.ChatMessagesEntity;
import com.example.demo.entity.ChatSessionsEntity;
import com.example.demo.model.dto.ChatDTO;
import com.example.demo.model.response.ChatMessageResponse;
import com.example.demo.model.response.ChatSessionResponse;
import com.example.demo.model.response.ChatSessionSummaryResponse;
import com.example.demo.repository.ChatMessageRepository;
import com.example.demo.repository.ChatSessionRepository;
import com.example.demo.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatServiceImpl implements ChatService {

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final RestTemplate restTemplate;

    @org.springframework.beans.factory.annotation.Value("${GRAPH_RAG_BASE_URL:http://localhost:8000}")
    private String graphRagBaseUrl;

    @Override
    public ChatMessageResponse chat(ChatDTO chatDTO, Integer userId) {
        // 1. Tìm hoặc tạo session
        ChatSessionsEntity session;
        if (chatDTO.getConversationId() != null) {
            session = chatSessionRepository.findById(chatDTO.getConversationId())
                    .orElseGet(() -> createNewSession(userId, chatDTO.getMessage()));
        } else {
            session = createNewSession(userId, chatDTO.getMessage());
        }

        List<ChatMessagesEntity> history = chatMessageRepository
                .findBySessionIdOrderByCreatedAtAsc(session.getId());

        ChatMessagesEntity userMessage = new ChatMessagesEntity();
        userMessage.setSession(session);
        userMessage.setRole("user");
        userMessage.setContent(chatDTO.getMessage());
        chatMessageRepository.save(userMessage);

        String aiReply = callAiService(session.getId(), chatDTO.getMessage(), history);

        ChatMessagesEntity aiMessage = new ChatMessagesEntity();
        aiMessage.setSession(session);
        aiMessage.setRole("ai");
        aiMessage.setContent(aiReply);
        chatMessageRepository.save(aiMessage);

        chatSessionRepository.save(session);

        return new ChatMessageResponse(aiMessage.getId(), session.getId(), "ai", aiReply, aiMessage.getCreatedAt());
    }

    @Override
    public List<ChatSessionSummaryResponse> getHistory(Integer userId) {
        List<ChatSessionsEntity> sessions = chatSessionRepository.findByUserIdOrderByUpdatedAtDesc(userId);
        return sessions.stream()
                .map(s -> new ChatSessionSummaryResponse(s.getId(), s.getTitle(), s.getCreatedAt(), s.getUpdatedAt()))
                .collect(Collectors.toList());
    }

    @Override
    public List<ChatMessageResponse> getSessionMessages(Long sessionId, Integer userId) {
        ChatSessionsEntity session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Phiên chat không tồn tại"));
        if (!session.getUserId().equals(userId)) {
            throw new RuntimeException("Không có quyền truy cập phiên chat này");
        }
        List<ChatMessagesEntity> msgs = chatMessageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);
        return msgs.stream()
                .map(m -> new ChatMessageResponse(m.getId(), sessionId, m.getRole(), m.getContent(), m.getCreatedAt()))
                .collect(Collectors.toList());
    }

    @Override
    public ChatSessionResponse getSession(Long sessionId, Integer userId) {
        ChatSessionsEntity session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Phiên chat không tồn tại"));
        if (!session.getUserId().equals(userId)) {
            throw new RuntimeException("Không có quyền truy cập phiên chat này");
        }
        List<ChatMessagesEntity> msgs = chatMessageRepository.findBySessionIdOrderByCreatedAtAsc(sessionId);
        List<ChatMessageResponse> msgResponses = msgs.stream()
                .map(m -> new ChatMessageResponse(m.getId(), sessionId, m.getRole(), m.getContent(), m.getCreatedAt()))
                .collect(Collectors.toList());
        return new ChatSessionResponse(session.getId(), session.getTitle(), session.getCreatedAt(), session.getUpdatedAt(), msgResponses);
    }

    @Override
    public void deleteSession(Long sessionId, Integer userId) {
        ChatSessionsEntity session = chatSessionRepository.findById(sessionId)
                .orElseThrow(() -> new RuntimeException("Phiên chat không tồn tại"));
        if (!session.getUserId().equals(userId)) {
            throw new RuntimeException("Không có quyền xóa phiên chat này");
        }
        chatSessionRepository.delete(session);
    }


    private ChatSessionsEntity createNewSession(Integer userId, String firstMessage) {
        ChatSessionsEntity s = new ChatSessionsEntity();
        s.setUserId(userId);
        String title = firstMessage.length() > 50
                ? firstMessage.substring(0, 50) + "..."
                : firstMessage;
        s.setTitle(title);
        return chatSessionRepository.save(s);
    }

    private String callAiService(Long sessionId, String message, List<ChatMessagesEntity> history) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            List<Map<String, String>> historyPayload = history.stream()
                    .map(m -> {
                        Map<String, String> entry = new HashMap<>();
                        // Map "ai" → "assistant" cho đúng format Python
                        entry.put("role", m.getRole().equals("ai") ? "assistant" : m.getRole());
                        entry.put("content", m.getContent());
                        return entry;
                    })
                    .collect(Collectors.toList());

            Map<String, Object> body = new HashMap<>();
            body.put("message", message);
            body.put("history", historyPayload);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

            String url = graphRagBaseUrl + "/chat";
            ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Object answer = response.getBody().get("answer");
                return answer != null ? answer.toString() : "Không có phản hồi từ AI.";
            }
            return "Xin lỗi, tôi không thể xử lý câu hỏi này lúc này.";
        } catch (Exception e) {
            return "Xin lỗi, dịch vụ AI tạm thời không khả dụng. Vui lòng thử lại sau.";
        }
    }
}
