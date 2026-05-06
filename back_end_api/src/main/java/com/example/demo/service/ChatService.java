package com.example.demo.service;

import com.example.demo.model.dto.ChatDTO;
import com.example.demo.model.response.ChatMessageResponse;
import com.example.demo.model.response.ChatSessionResponse;
import com.example.demo.model.response.ChatSessionSummaryResponse;

import java.util.List;

public interface ChatService {
    /**
     * Gửi tin nhắn, forward sang AI service, lưu lịch sử, trả về câu trả lời.
     */
    ChatMessageResponse chat(ChatDTO chatDTO, Integer userId);

    /**
     * Lấy danh sách các cuộc hội thoại của user (chỉ metadata, không kèm messages).
     */
    List<ChatSessionSummaryResponse> getHistory(Integer userId);

    /**
     * Lấy toàn bộ messages của một cuộc hội thoại theo sessionId.
     */
    List<ChatMessageResponse> getSessionMessages(Long sessionId, Integer userId);

    /**
     * Lấy chi tiết 1 phiên chat theo sessionId (bao gồm messages).
     */
    ChatSessionResponse getSession(Long sessionId, Integer userId);

    /**
     * Xóa phiên chat theo sessionId (chỉ chủ sở hữu mới được xóa).
     */
    void deleteSession(Long sessionId, Integer userId);
}
