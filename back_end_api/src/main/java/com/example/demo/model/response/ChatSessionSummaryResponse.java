package com.example.demo.model.response;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Chỉ chứa metadata của session, không kèm messages.
 * Dùng cho endpoint GET /chat/history (danh sách các cuộc hội thoại).
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class
ChatSessionSummaryResponse {
    private Long id;
    private String title;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
