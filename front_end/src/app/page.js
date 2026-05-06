"use client";

import { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import ChatArea from '../components/ChatArea';
import { storage } from '../utils/storage';

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);

  // Load active session từ API khi mount
  useEffect(() => {
    const activeId = storage.getActiveSessionId();
    if (activeId) {
      loadSession(Number(activeId));
    }
  }, []);

  /**
   * Load messages của 1 conversation theo sessionId.
   * Dùng endpoint mới: GET /chat/history/{sessionId} → trả về List<ChatMessageResponse>
   * Mỗi item: { id, role, content, createdAt }
   */
  const loadSession = async (sessionId) => {
    try {
      const { apiFetch } = await import('../utils/api');
      const messages = await apiFetch(`/chat/history/${sessionId}`, { method: 'GET' });
      // messages: [{ id, role, content, createdAt }]
      const msgs = (messages || []).map(m => ({ role: m.role, text: m.content }));
      setMessages(msgs);
      setCurrentSessionId(sessionId);
      storage.setActiveSession(sessionId);
    } catch (err) {
      // Session không tồn tại hoặc lỗi — bắt đầu cuộc trò chuyện mới
      storage.clearActiveSession();
    }
  };

  const resetChat = () => {
    setMessages([]);
    setCurrentSessionId(null);
    storage.clearActiveSession();
  };

  return (
    <div className="app-container">
      <Sidebar onNewChat={resetChat} />
      <ChatArea
        messages={messages}
        setMessages={setMessages}
        currentSessionId={currentSessionId}
        setCurrentSessionId={(id) => {
          setCurrentSessionId(id);
          if (id) storage.setActiveSession(id);
        }}
      />
    </div>
  );
}