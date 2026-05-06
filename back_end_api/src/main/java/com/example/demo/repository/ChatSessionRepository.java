package com.example.demo.repository;

import com.example.demo.entity.ChatSessionsEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatSessionRepository extends JpaRepository<ChatSessionsEntity, Long> {
    List<ChatSessionsEntity> findByUserIdOrderByUpdatedAtDesc(Integer userId);
}
