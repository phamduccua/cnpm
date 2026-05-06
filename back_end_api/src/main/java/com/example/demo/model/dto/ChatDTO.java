package com.example.demo.model.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ChatDTO {
    private Long conversationId;  // null = tạo session mới, có giá trị = tiếp tục session cũ
    private String message;
}
