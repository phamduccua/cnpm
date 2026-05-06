package com.example.demo.repository;

import com.example.demo.entity.ChatMessagesEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessagesEntity, Long> {
    List<ChatMessagesEntity> findBySessionIdOrderByCreatedAtAsc(Long sessionId);
}
